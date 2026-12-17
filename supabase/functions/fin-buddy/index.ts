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

    const { data: { user } } = await userClient.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) return json({ error: "Please sign in first." }, 401);

    const body = await req.json().catch(() => ({}));
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    if (body?.action === "usage") {
      const { tier } = await getUserTierAndScope(db, user.id);
      const usage = await getUsageSummary(db, user.id, tier);
      return json({ usage });
    }

    const result = await askFin({
      db,
      userId: user.id,
      message: body?.message,
      channel: "web",
      currentModule: body?.currentModule,
      previousInteractionId: body?.previousInteractionId,
      recentMessages: body?.recentMessages,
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
