import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, json, requireAdmin } from "../_shared/admin-auth.ts";
import { ensureStore, listStoreDocs, deleteDocs, uploadFile, importIntoStore, metaOf, type StoreDoc } from "../_shared/fin-store.ts";

// Strips scripts, styles, SVGs, and tags while preserving paragraphs and headings
function sanitizeToCleanText(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    // Convert headings and paragraphs to structured text
    .replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, "\n\n### $1\n")
    .replace(/<p[^>]*>([\s\S]*?)<\/p>/gi, "\n$1\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n\s*\n+/g, "\n\n")
    .trim();
}

type Mod = { slug: string; title: string; category: string | null; storage_path: string | null; default_path: string | null; is_published: boolean };

const docPrefix = (slug: string) => `FinLit Guide - ${slug} - `;
const slugOfDoc = (d: StoreDoc): string | null => {
  const meta = metaOf(d, "slug");
  if (meta) return meta;
  const parts = d.displayName?.split(" - ");
  return parts && parts[0] === "FinLit Guide" && parts.length >= 3 ? parts[1] : null;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) return json({ error: "Missing GEMINI_API_KEY secret" }, 500);

    // Admins only: this function spends Gemini quota and reads every lesson.
    const admin = await requireAdmin(req);
    if (admin.error) return admin.error;
    const db = admin.db!;

    // Optional { slug } syncs a single lesson (used automatically after an edit); no body syncs everything.
    const body = await req.json().catch(() => ({}));
    const onlySlug: string | null = typeof body?.slug === "string" ? body.slug : null;

    const store = await ensureStore(geminiApiKey);
    const storeDocs = await listStoreDocs(store, geminiApiKey);

    let q = db.from("learning_modules").select("slug, title, category, storage_path, default_path, is_published");
    if (onlySlug) q = q.eq("slug", onlySlug);
    const { data: modules, error: modErr } = await q;
    if (modErr) throw modErr;

    // Read the lesson exactly the way learners get it (see module-content): the admin-uploaded
    // version first, otherwise the built-in original.
    const tryGet = async (path: string | null) => {
      if (!path) return null;
      const { data } = await db.storage.from("modules").download(path);
      return data ? await data.text() : null;
    };
    const loadHtml = async (m: Mod) => {
      const builtin = m.default_path ? `builtin/${m.default_path.split("/").pop()}` : null;
      return (await tryGet(m.storage_path)) ?? (await tryGet(builtin));
    };

    const results: Record<string, unknown>[] = [];
    const liveSlugs = new Set<string>();

    const syncOne = async (mod: Mod) => {
      const rawHtml = mod.is_published ? await loadHtml(mod) : null;
      if (!rawHtml) {
        // Unpublished or empty: make sure Fin can no longer quote it.
        await deleteDocs(storeDocs.filter((d) => slugOfDoc(d) === mod.slug), geminiApiKey);
        results.push({ slug: mod.slug, status: mod.is_published ? "skipped (no content)" : "removed (unpublished)" });
        return;
      }
      liveSlugs.add(mod.slug);

      const documentText = `FINLIT EDUCATIONAL GUIDE: ${mod.title}\nMODULE SLUG: ${mod.slug}\nCATEGORY: ${mod.category ?? ""}\n\n${sanitizeToCleanText(rawHtml)}`;

      // 1. Temporary upload  2. Import into the persistent search store
      const up = await uploadFile(geminiApiKey, `${docPrefix(mod.slug)}${mod.title}`, "text/plain", new TextEncoder().encode(documentText));
      if (!up.fileName) { results.push({ slug: mod.slug, error: up.error }); return; }
      const imp = await importIntoStore(geminiApiKey, store, up.fileName, [
        { key: "slug", stringValue: mod.slug },
        { key: "kind", stringValue: "lesson" },
      ]);
      if (imp.error) { results.push({ slug: mod.slug, error: imp.error }); return; }

      // 3. Replace: drop the previous version(s) of this lesson now that the new one is in
      await deleteDocs(storeDocs.filter((d) => slugOfDoc(d) === mod.slug), geminiApiKey);
      results.push({ slug: mod.slug, status: "synced" });
    };

    // Small batches keep a full sync fast without hammering the API
    const list = (modules ?? []) as Mod[];
    for (let i = 0; i < list.length; i += 3) await Promise.all(list.slice(i, i + 3).map(syncOne));

    // Single-lesson sync for a lesson that was deleted from the site: remove it from the store too
    if (onlySlug && list.length === 0) {
      await deleteDocs(storeDocs.filter((d) => slugOfDoc(d) === onlySlug), geminiApiKey);
      results.push({ slug: onlySlug, status: "removed (lesson deleted)" });
    }
    // Full sync: clear out lessons that no longer exist or are no longer published
    // (reference documents have no "slug", so they are never touched here)
    if (!onlySlug) {
      const stale = storeDocs.filter((d) => { const s = slugOfDoc(d); return s && !liveSlugs.has(s); });
      await deleteDocs(stale, geminiApiKey);
    }

    const failed = results.filter((r) => r.error).length;
    return json({
      ok: failed === 0,
      store,
      message: `Fin is up to date: ${results.filter((r) => r.status === "synced").length} lesson(s) synced${failed ? `, ${failed} failed` : ""}.`,
      results,
    });
  } catch (err: unknown) {
    console.error("sync-fin-guides failed:", err);
    return json({ error: err instanceof Error ? err.message : "Failed to sync guides" }, 500);
  }
});
