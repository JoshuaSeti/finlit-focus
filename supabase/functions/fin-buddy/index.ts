import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/admin-auth.ts";
import { askFin, getUsageSummary, getUserTierAndScope } from "../_shared/fin-core.ts";

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });

    const body = await req.json().catch(() => ({}));
    const { data: { user } } = auth
      ? await userClient.auth.getUser(auth.replace("Bearer ", ""))
      : { data: { user: null } };

    const guestIdRaw = typeof body?.guestId === "string" ? body.guestId.trim() : null;

    if (!user && !guestIdRaw) {
      return json({ error: "Please sign in first." }, 401);
    }

    // Assign user UUID or map guest ID to a valid UUID format for PostgreSQL
    let effectiveUserId = user?.id;
    if (!effectiveUserId && guestIdRaw) {
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(guestIdRaw);
      if (isUuid) {
        effectiveUserId = guestIdRaw;
      } else {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(guestIdRaw));
        const hex = Array.from(new Uint8Array(buf)).slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
        effectiveUserId = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
      }
    }

    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (body?.action === "usage") {
      if (!user) return json({ usage: null });
      const { tier } = await getUserTierAndScope(db, user.id);
      const usage = await getUsageSummary(db, user.id, tier);
      return json({ usage });
    }

    const result = await askFin({
      db,
      userId: effectiveUserId!,
      message: body?.message,
      channel: "web",
      currentModule: body?.currentModule,
      previousInteractionId: body?.previousInteractionId,
      recentMessages: body?.recentMessages,
      timeoutBudgetMs: 95_000,
    });

    if (!result.ok) {
      return json(
        { error: result.reply, code: result.code, usage: result.usage },
        result.httpStatus
      );
    }

    return json({
      reply: result.reply,
      interactionId: result.interactionId,
      sources: result.sources,
      grounded: result.grounded,
      usage: result.usage,
    });
  } catch (err) {
    console.error("Error in fin-buddy function:", err);
    return json({ error: "Fin is unavailable right now. Please try again shortly." }, 500);
  }
});
