import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/admin-auth.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // Allow either CRON_SECRET header OR signed-in Admin user
    const cronSecret = Deno.env.get("CRON_SECRET");
    const gotSecret = req.headers.get("x-cron-secret");
    let authorized = Boolean(cronSecret && gotSecret === cronSecret);

    if (!authorized) {
      const auth = req.headers.get("Authorization") ?? "";
      const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
        global: { headers: { Authorization: auth } },
      });
      const { data: { user } } = await userClient.auth.getUser(auth.replace("Bearer ", ""));
      if (user) {
        const { data: roles } = await db.from("user_roles").select("role").eq("user_id", user.id);
        authorized = Boolean(roles?.some((r: { role: string }) => r.role === "admin" || r.role === "super_admin"));
      }
    }

    if (!authorized) return json({ error: "Unauthorized" }, 401);

    const fxRes = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(8000),
    });
    if (!fxRes.ok) return json({ error: `FX feed HTTP ${fxRes.status}` }, 502);

    const fx = await fxRes.json();
    const zmw = Number(fx?.rates?.ZMW);
    const zar = Number(fx?.rates?.ZAR);
    if (!Number.isFinite(zmw) || !Number.isFinite(zar) || zar <= 0) {
      return json({ error: "FX feed missing ZMW/ZAR" }, 502);
    }

    const zarToZmw = zmw / zar;
    const now = new Date().toISOString();

    const { error } = await db.from("market_rates").upsert([
      {
        key: "USD_ZMW_Mid_Rate",
        value: `1 USD = K${zmw.toFixed(2)} (mid-market reference)`,
        source: "ExchangeRate-API",
        updated_at: now,
      },
      {
        key: "ZAR_ZMW_Mid_Rate",
        value: `1 ZAR = K${zarToZmw.toFixed(2)} (mid-market reference)`,
        source: "ExchangeRate-API",
        updated_at: now,
      },
    ]);
    if (error) throw error;

    return json({ ok: true, usdZmw: zmw.toFixed(2), zarZmw: zarToZmw.toFixed(2) });
  } catch (err) {
    console.error("sync-market-rates error:", err);
    return json({ error: "Failed to sync market rates." }, 500);
  }
});
