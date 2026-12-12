import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders, json, requireAdmin } from "../_shared/admin-auth.ts";
import { ensureStore, listStoreDocs, deleteDocs, uploadFile, importIntoStore, metaOf, type StoreDoc } from "../_shared/fin-store.ts";

// Reference documents (tax codes, regulations, policy papers…) uploaded from Admin → Fin Sources.
// Each one is read from private storage, sent to Gemini, and indexed so Fin can cite it.

const ALLOWED_MIME = new Set([
  "application/pdf",
  "text/plain",
  "text/markdown",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
]);
const MAX_BYTES = 20 * 1024 * 1024; // keeps the function comfortably inside its memory limit
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const prefix = (id: string) => `FinLit Reference - ${id} - `;
const idOfDoc = (d: StoreDoc): string | null => {
  const m = metaOf(d, "source_id");
  if (m) return m;
  const parts = d.displayName?.split(" - ");
  return parts && parts[0] === "FinLit Reference" && parts.length >= 3 ? parts[1] : null;
};

type Source = { id: string; title: string; storage_path: string; mime_type: string; enabled: boolean };

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");
    if (!apiKey) return json({ error: "Missing GEMINI_API_KEY secret" }, 500);

    const admin = await requireAdmin(req);
    if (admin.error) return admin.error;
    const db = admin.db!;

    // { id } syncs one document (also handles "disabled" and "deleted"); { all: true } re-syncs everything.
    const body = await req.json().catch(() => ({}));
    const all = body?.all === true;
    const id: string | null = typeof body?.id === "string" ? body.id : null;
    if (!all && (!id || !UUID.test(id))) return json({ error: "A valid source id is required." }, 400);

    const store = await ensureStore(apiKey);
    const storeDocs = await listStoreDocs(store, apiKey);

    let q = db.from("fin_sources").select("id, title, storage_path, mime_type, enabled");
    if (!all) q = q.eq("id", id!);
    const { data: rows, error: rowsErr } = await q;
    if (rowsErr) throw rowsErr;
    const sources = (rows ?? []) as Source[];

    const setStatus = (sid: string, patch: Record<string, unknown>) => db.from("fin_sources").update(patch).eq("id", sid);
    const results: Record<string, unknown>[] = [];

    const syncOne = async (s: Source) => {
      const old = storeDocs.filter((d) => idOfDoc(d) === s.id);

      if (!s.enabled) {
        await deleteDocs(old, apiKey);
        await setStatus(s.id, { sync_status: "disabled", sync_error: null });
        results.push({ id: s.id, status: "disabled (removed from Fin)" });
        return;
      }
      const fail = async (msg: string) => {
        await setStatus(s.id, { sync_status: "failed", sync_error: msg });
        results.push({ id: s.id, error: msg });
      };

      if (!ALLOWED_MIME.has(s.mime_type)) return fail("Unsupported file type. Use PDF, Word (.docx), .txt or .md.");
      const { data: blob } = await db.storage.from("fin-sources").download(s.storage_path);
      if (!blob) return fail("Could not read the uploaded file from storage.");
      if (blob.size > MAX_BYTES) return fail("File is larger than 20 MB. Please split it into parts.");

      const up = await uploadFile(apiKey, `${prefix(s.id)}${s.title}`, s.mime_type, new Uint8Array(await blob.arrayBuffer()));
      if (!up.fileName) return fail(up.error ?? "Upload to Gemini failed.");
      const imp = await importIntoStore(apiKey, store, up.fileName, [
        { key: "kind", stringValue: "reference" },
        { key: "source_id", stringValue: s.id },
      ]);
      if (imp.error) return fail(imp.error);

      await deleteDocs(old, apiKey); // replace any earlier copy only after the new one is in
      await setStatus(s.id, { sync_status: "synced", sync_error: null, synced_at: new Date().toISOString() });
      results.push({ id: s.id, status: "synced" });
    };

    for (const s of sources) await syncOne(s); // one at a time: these files can be large

    // Deleted from the admin page (row gone) -> remove from Fin
    if (!all && sources.length === 0) {
      await deleteDocs(storeDocs.filter((d) => idOfDoc(d) === id), apiKey);
      results.push({ id, status: "removed (deleted)" });
    }
    if (all) {
      const live = new Set(sources.map((s) => s.id));
      await deleteDocs(storeDocs.filter((d) => { const x = idOfDoc(d); return x && !live.has(x); }), apiKey);
    }

    const failed = results.filter((r) => r.error).length;
    return json({ ok: failed === 0, store, message: failed ? `${failed} document(s) failed.` : "Fin is up to date.", results });
  } catch (err: unknown) {
    console.error("sync-fin-sources failed:", err);
    return json({ error: err instanceof Error ? err.message : "Failed to sync sources" }, 500);
  }
});
