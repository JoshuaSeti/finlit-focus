import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Strips scripts, styles, SVGs, and tags while preserving paragraphs and headings
function sanitizeToCleanText(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    // Convert headings and paragraphs to structured text
    .replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, "\n\n### $1\n")
    .replace(/<p[^>]*>(.*?)<\/p>/gi, "\n$1\n")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "\n- $1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\n\s*\n\s*\n/g, "\n\n")
    .trim();
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) {
      return new Response(JSON.stringify({ error: "Missing GEMINI_API_KEY secret" }), { status: 500, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch all published modules from the database
    const { data: modules, error: modErr } = await supabase
      .from("learning_modules")
      .select("slug, title, category, storage_path")
      .eq("is_published", true);

    if (modErr) throw modErr;

    const syncedResults: any[] = [];

    for (const mod of modules || []) {
      let rawHtml = "";

      // 1. Fetch module HTML (from storage bucket or public fallback)
      if (mod.storage_path) {
        const { data: blob } = await supabase.storage.from("modules").download(mod.storage_path);
        if (blob) rawHtml = await blob.text();
      }

      if (!rawHtml) {
        // Fallback: fetch from public app assets
        const publicUrl = `https://www.finlit-zm.org/modules/${mod.slug}.html`;
        const res = await fetch(publicUrl);
        if (res.ok) rawHtml = await res.text();
      }

      if (!rawHtml) continue;

      // 2. Sanitize HTML to pure educational guide text
      const cleanBody = sanitizeToCleanText(rawHtml);
      const documentText = `FINLIT EDUCATIONAL GUIDE: ${mod.title}\nMODULE SLUG: ${mod.slug}\nCATEGORY: ${mod.category}\n\n${cleanBody}`;

      // 3. Upload clean document to Google Gemini Files API
      const boundary = "---------------------------FinLitSyncBoundary";
      const metadata = JSON.stringify({
        file: {
          display_name: `FinLit Guide - ${mod.slug} - ${mod.title}`,
          mime_type: "text/plain",
        },
      });

      const bodyParts = [
        `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
        `--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${documentText}\r\n`,
        `--${boundary}--\r\n`,
      ].join("");

      const uploadRes = await fetch(
        `https://generativelanguage.googleapis.com/upload/v1beta/files?key=${geminiApiKey}`,
        {
          method: "POST",
          headers: {
            "X-Goog-Upload-Protocol": "multipart",
            "Content-Type": `multipart/related; boundary=${boundary}`,
          },
          body: bodyParts,
        }
      );

      const uploadJson = await uploadRes.json();
      syncedResults.push({
        slug: mod.slug,
        title: mod.title,
        fileUri: uploadJson.file?.uri || uploadJson.file?.name,
      });
    }

    return new Response(
      JSON.stringify({
        ok: true,
        message: `Successfully sanitized and synced ${syncedResults.length} modules to Gemini File Store`,
        modules: syncedResults,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || "Failed to sync guides" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
