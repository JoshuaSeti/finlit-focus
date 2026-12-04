import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_FILE_RE = /^[A-Za-z0-9._-]{1,120}$/;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"]);

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function extractFile(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const s = value.trim();
  if (s.startsWith("team-photo:")) {
    const p = s.slice("team-photo:".length).trim();
    return SAFE_FILE_RE.test(p) && !p.includes("..") ? p : null;
  }
  const m = /\/storage\/v1\/object\/sign\/team-photos\/([^/?#]+)/.exec(s);
  if (m?.[1]) {
    try {
      const decoded = decodeURIComponent(m[1]);
      return SAFE_FILE_RE.test(decoded) && !decoded.includes("..") ? decoded : null;
    } catch {
      return null;
    }
  }
  return null;
}

function memberOwnsPhoto(imageUrl: unknown, gallery: unknown, targetPath: string): boolean {
  if (extractFile(imageUrl) === targetPath) return true;
  if (Array.isArray(gallery)) {
    for (const item of gallery) {
      const rawUrl = typeof item === "string" ? item : (item as { url?: unknown } | null)?.url;
      if (extractFile(rawUrl) === targetPath) return true;
    }
  }
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const origin = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    let memberId = "";
    let path = "";
    if (req.method === "GET") {
      const url = new URL(req.url);
      memberId = (url.searchParams.get("member") ?? "").trim();
      path = (url.searchParams.get("path") ?? "").trim();
    } else if (req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      memberId = typeof body?.memberId === "string" ? body.memberId.trim() : "";
      path = typeof body?.path === "string" ? body.path.trim() : "";
    } else {
      return json({ error: "Method not allowed" }, 405);
    }

    if (!UUID_RE.test(memberId) || !SAFE_FILE_RE.test(path) || path.includes("..")) {
      return json({ error: "Not found" }, 404);
    }

    const db = createClient(origin, serviceKey);
    const { data: member } = await db
      .from("team_members")
      .select("id,is_active,image_url,gallery")
      .eq("id", memberId)
      .maybeSingle();

    if (!member || !memberOwnsPhoto(member.image_url, member.gallery, path)) {
      return json({ error: "Not found" }, 404);
    }

    if (!member.is_active) {
      const authHeader = req.headers.get("Authorization") ?? "";
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
      if (!token || token === anonKey) return json({ error: "Not found" }, 404);
      const userClient = createClient(origin, anonKey, {
        global: { headers: { Authorization: `Bearer ${token}` } },
      });
      const { data: userData } = await userClient.auth.getUser(token);
      const callerId = userData.user?.id ?? null;
      if (!callerId) return json({ error: "Not found" }, 404);
      const { data: roles } = await db.from("user_roles").select("role").eq("user_id", callerId);
      const isAdmin = !!roles?.some((r: { role: string }) => r.role === "admin" || r.role === "super_admin");
      if (!isAdmin) return json({ error: "Not found" }, 404);
    }

    const { data: blob, error } = await db.storage.from("team-photos").download(path);
    if (error || !blob || blob.size > 10 * 1024 * 1024 || !ALLOWED_TYPES.has(blob.type)) {
      return json({ error: "Not found" }, 404);
    }

    return new Response(blob, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": blob.type,
        "Cache-Control": member.is_active ? "no-store" : "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return json({ error: "Something went wrong." }, 500);
  }
});