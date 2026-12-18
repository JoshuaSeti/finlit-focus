import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/admin-auth.ts";

const enc = new TextEncoder();

function normalizeZmPhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 10 && d.startsWith("0")) d = "260" + d.slice(1);
  if (d.length < 10 || d.length > 15) return null;
  return d;
}

function randomCode(len = 8): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  return "FL-" + [...bytes].map((b) => alphabet[b % alphabet.length]).join("");
}

async function sha256Hex(value: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const { data: { user } } = await userClient.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) return json({ error: "Please sign in first." }, 401);

    const body = await req.json().catch(() => ({}));
    const phone = normalizeZmPhone(String(body?.phone ?? ""));
    if (!phone) return json({ error: "Please enter a valid WhatsApp phone number." }, 400);

      const purpose = body?.purpose === "diagnostic" ? "diagnostic" : "change_number";
    const botNumber = (
      Deno.env.get("WHATSAPP_BOT_NUMBER") ??
      Deno.env.get("WHATSAPP_BUSINESS_NUMBER") ??
      "260958213083"
    ).replace(/\D/g, "");
    if (!botNumber) return json({ error: "WHATSAPP_BOT_NUMBER secret is not configured." }, 500);

    const code = randomCode(8);
    const tokenHash = await sha256Hex(code);
    const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();

    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const { error } = await db.from("whatsapp_link_tokens").insert({
      user_id: user.id,
      token_hash: tokenHash,
      expected_phone: phone,
      purpose,
      expires_at: expiresAt,
    });
    if (error) throw error;

    const prefill =
      purpose === "diagnostic"
        ? `Hi Fin, I'm starting my FinLit diagnostic! [Ref: ${code}]`
        : `Hi Fin, I'm confirming my WhatsApp number on FinLit! [Ref: ${code}]`;

    return json({
      waUrl: `https://wa.me/${botNumber}?text=${encodeURIComponent(prefill)}`,
      expectedPhone: `+${phone}`,
      expiresAt,
    });
  } catch (err) {
    console.error("whatsapp-link error:", err);
    return json({ error: "Could not create WhatsApp link." }, 500);
  }
});
