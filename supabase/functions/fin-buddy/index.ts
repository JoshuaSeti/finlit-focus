import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SYSTEM_INSTRUCTION = `You are "Fin", a friendly, supportive, and practical financial literacy study buddy for FinLit learners in Zambia.

Core rules:
1. Ground your answers in the uploaded FinLit lesson modules and guides using the file_search tool.
2. Cite the specific lesson, module, or guide section you drew your explanation from.
3. Keep concepts simple, clear, and relatable to Zambian day-to-day life (e.g. mobile money, Chilimba, grocery trading, side hustles, emergency savings in Kwacha).
4. Tone: Encouraging, respectful, educational. Greet warmly (e.g. "Mwaiseni mukwai", "Hello there").
5. Disclaimer: Remind the user when relevant that your answers are educational guidance to help them learn, not formal personal financial or investment advice.`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    const fileSearchStoreName = Deno.env.get("FILE_SEARCH_STORE_NAME");

    if (!geminiApiKey) {
      return new Response(
        JSON.stringify({ error: "GEMINI_API_KEY is not configured in project secrets." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { message, previousInteractionId, currentModule } = await req.json();

    if (!message || typeof message !== "string") {
      return new Response(
        JSON.stringify({ error: "A message string is required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Helper to call Google Interactions API
    const callInteractionsApi = async (model: string) => {
      const payload: Record<string, unknown> = {
        model,
        input: {
          parts: [
            {
              text: currentModule
                ? `[Context: Learner is currently viewing module: ${currentModule}]\n\nQuestion: ${message}`
                : message,
            },
          ],
        },
        system_instruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
      };

      if (previousInteractionId) {
        payload.previous_interaction_id = previousInteractionId;
      }

      if (fileSearchStoreName) {
        payload.tools = [
          {
            file_search: {
              store: fileSearchStoreName,
            },
          },
        ];
      }

      return await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey,
        },
        body: JSON.stringify(payload),
      });
    };

    // Try primary model (gemini-4-hydrogen), fallback to gemini-3.5-flash-lite on 429/503
    let res = await callInteractionsApi("gemini-4-hydrogen");

    if (res.status === 429 || res.status === 503) {
      console.warn(`Primary model rate-limited (${res.status}), trying fallback model gemini-3.5-flash-lite`);
      res = await callInteractionsApi("gemini-3.5-flash-lite");
    }

    if (!res.ok) {
      const errText = await res.text();
      console.error("Gemini API error:", res.status, errText);
      return new Response(
        JSON.stringify({ error: "Google Gemini API error", details: errText }),
        { status: res.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await res.json();
    const replyText =
      data.output?.parts?.map((p: { text?: string }) => p.text || "").join("") ||
      data.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") ||
      "I'm here to help, but I couldn't generate a complete response. Could you rephrase your question?";

    const sources =
      data.grounding_metadata?.web_search_sources ||
      data.grounding_metadata?.grounding_chunks ||
      [];

    return new Response(
      JSON.stringify({
        reply: replyText,
        interactionId: data.id || data.interaction_id || null,
        sources,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: unknown) {
    console.error("Error in fin-buddy function:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
