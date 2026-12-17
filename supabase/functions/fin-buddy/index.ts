import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, json } from "../_shared/admin-auth.ts";
import { findStore } from "../_shared/fin-store.ts";

// ---- Settings (change with Supabase secrets, no redeploy of code needed) ----------------------
const PRIMARY_MODEL = Deno.env.get("FIN_MODEL") ?? "gemini-3.5-flash";
const FALLBACK_MODEL = Deno.env.get("FIN_FALLBACK_MODEL") ?? "gemini-3.1-flash-lite";
const int = (name: string, fallback: number) => { const n = Number(Deno.env.get(name)); return Number.isFinite(n) && Deno.env.get(name) ? Math.floor(n) : fallback; };
const FREE_PROMPTS = int("FIN_FREE_PROMPTS", 2);              // free learners: prompts in total, ever
const PAID_DAILY_PROMPTS = int("FIN_PAID_DAILY_PROMPTS", 20); // paid learners: prompts per day
const GLOBAL_DAILY_PROMPTS = int("FIN_GLOBAL_DAILY_PROMPTS", 0); // everyone combined, per day. 0 = no site-wide cap
const MAX_MESSAGE_CHARS = 1000;
const NIL_USER = "00000000-0000-0000-0000-000000000000";

const SYSTEM_INSTRUCTION = `You are "Fin", a friendly and practical financial literacy study buddy for FinLit learners in Zambia.

Core rules:
1. Ground your answers in the uploaded FinLit lesson modules and reference documents using the file_search tool.
2. Cite the specific lesson, module, or document you drew your explanation from.
3. Keep concepts simple and relatable to Zambian day-to-day life (mobile money, chilimba, grocery trading, side hustles, emergency savings in Kwacha), but only bring in an example where it actually helps.
4. Talk the way a warm, knowledgeable friend would in a text conversation: natural, direct and relaxed, never scripted. Use contractions and plain words, and answer the question straight away. When it fits, react to what the learner said in a few words ("Good one," "That trips a lot of people up") but never flatter.
5. Do not open replies with a greeting, and never use "Mwaiseni mukwai" or any other formal welcome phrase. Only say hello if the learner says hello first, and then keep it to a simple "Hi". Use local words only when they fit naturally in a sentence.
6. Write like texts: two to four short paragraphs, each one to three sentences, separated by blank lines (each paragraph is sent as its own message). Use a short list only for real steps, with its one-line lead-in ending in a colon. Use bold sparingly for key terms. No headings, and don't end every reply with a question or an offer to help more.
7. Disclaimer: Mention only when relevant that your answers are educational guidance, not formal personal financial, legal, tax or investment advice. Do not repeat it in every reply.
8. Only use the material you are given. If the answer is not in it, say so plainly instead of guessing.
9. When you rely on a reference document such as a tax code or regulation, say that it is a reference document, and remind the learner that laws and rates change, so they should confirm with the official source or a qualified professional before acting.`;

// ---- Who is this learner? --------------------------------------------------------------------
// KEEP IN SYNC with supabase/functions/module-content/index.ts (the free starter lesson rules).
const PASS = 0.66;
const ORDER = ["group-0", "group-1", "group-2", "group-3", "group-4"];
const START: Record<string, string> = {
  "group-0": "module-0a", "group-1": "module-1-0", "group-2": "module-2-0", "group-3": "module-3-0", "group-4": "module-4-0",
};
function freeSlug(scores: any): string | null {
  if (!scores || typeof scores !== "object") return null;
  const work = ORDER.filter((g) => { const s = scores[g]; return !(s && s.t > 0 && s.c / s.t >= PASS); });
  return START[work[0] ?? "group-4"];
}

// Day boundaries follow Zambian time (Africa/Lusaka is UTC+2, no daylight saving).
const lusakaDay = () => new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10);

type Tier = "admin" | "paid" | "free";

// Resolved once per warm instance. FILE_SEARCH_STORE_NAME is optional: if unset, the store is found by name.
let cachedStore: string | null = null;
async function resolveStore(apiKey: string): Promise<string | null> {
  const fromEnv = Deno.env.get("FILE_SEARCH_STORE_NAME");
  if (fromEnv) return fromEnv;
  if (!cachedStore) cachedStore = await findStore(apiKey);
  return cachedStore;
}

// Display names written by the sync functions:
//   "FinLit Guide - <slug> - <title>"        (lessons)
//   "FinLit Reference - <id> - <title>"      (admin-uploaded reference documents)
function parseDisplayName(fileName: string | undefined) {
  if (!fileName) return { title: "Lesson guide", kind: "lesson" as const, slug: undefined as string | undefined };
  const parts = fileName.split(" - ");
  if (parts[0] === "FinLit Guide" && parts.length >= 3) return { title: parts.slice(2).join(" - "), kind: "lesson" as const, slug: parts[1] };
  if (parts[0] === "FinLit Reference" && parts.length >= 3) return { title: parts.slice(2).join(" - "), kind: "reference" as const, slug: undefined };
  return { title: fileName, kind: "lesson" as const, slug: undefined };
}

// Interactions API (post May-2026 "steps" schema): text lives in model_output steps,
// citations are `annotations` on each text block.
function extractReply(data: any) {
  let text = "";
  const sources = new Map<string, { title: string; kind: string; slug?: string; page?: number }>();
  for (const step of data?.steps ?? []) {
    if (step?.type !== "model_output") continue;
    for (const block of step.content ?? []) {
      if (block?.type !== "text") continue;
      text += block.text ?? "";
      for (const a of block.annotations ?? []) {
        if (a?.type && a.type !== "file_citation") continue;
        const key = a.file_name ?? a.source;
        if (!key || sources.has(key)) continue;
        const { title, kind, slug } = parseDisplayName(a.file_name);
        sources.set(key, { title, kind, slug, page: a.page_number });
      }
    }
  }
  if (!text && typeof data?.output_text === "string") text = data.output_text;
  return { text, sources: [...sources.values()] };
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) return json({ error: "GEMINI_API_KEY is not configured in project secrets." }, 500);

    // 1. Must be a signed-in learner (the public anon key alone is not enough).
    const url = Deno.env.get("SUPABASE_URL")!;
    const auth = req.headers.get("Authorization") ?? "";
    const userClient = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser(auth.replace("Bearer ", ""));
    if (!user) return json({ error: "Please sign in first." }, 401);

    const body = await req.json().catch(() => ({}));
    const db = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    // 2. Work out the tier from the database (never from anything the browser says).
    const { data: roles } = await db.from("user_roles").select("role").eq("user_id", user.id);
    const isAdmin = !!roles?.some((r: { role: string }) => r.role === "admin" || r.role === "super_admin");
    let tier: Tier = "free";
    let scopeFilter: string | undefined; // undefined = the whole catalogue
    if (isAdmin) tier = "admin";
    else {
      const { data: paid } = await db.from("lesson_access").select("user_id").eq("user_id", user.id).gt("expires_at", new Date().toISOString()).maybeSingle();
      if (paid) tier = "paid";
      else {
        // Free learners may only draw on their own free starter lesson (plus reference documents),
        // so Fin can never be used to read paid lessons.
        const { data: pr } = await db.from("placement_results").select("scores")
          .eq("user_id", user.id).eq("server_scored", true).order("created_at", { ascending: false }).limit(1);
        const slug = freeSlug(pr?.[0]?.scores);
        scopeFilter = slug ? `(slug="${slug}" OR kind="reference")` : `kind="reference"`;
      }
    }

    const day = lusakaDay();
    const budget = tier === "free" ? { bucket: "free-lifetime", limit: FREE_PROMPTS, period: "lifetime" }
      : tier === "paid" ? { bucket: `day:${day}`, limit: PAID_DAILY_PROMPTS, period: "day" }
      : null; // admins are unlimited

    const usageOf = (used: number) => ({
      tier, period: budget?.period ?? null, limit: budget?.limit ?? null, used,
      remaining: budget ? Math.max(budget.limit - used, 0) : null,
    });

    // 2b. "How many prompts do I have left?" (does not spend one)
    if (body?.action === "usage") {
      let used = 0;
      if (budget) {
        const { data: row } = await db.from("fin_usage").select("count").eq("user_id", user.id).eq("bucket", budget.bucket).maybeSingle();
        used = row?.count ?? 0;
      }
      return json({ usage: usageOf(used) });
    }

    // 3. Validate the question
    const { message, previousInteractionId, currentModule, recentMessages } = body;
    if (!message || typeof message !== "string") return json({ error: "A message string is required." }, 400);
    if (message.length > MAX_MESSAGE_CHARS) return json({ error: `Please keep your question under ${MAX_MESSAGE_CHARS} characters.` }, 400);

    // 4. Make sure there is something to search BEFORE spending a prompt.
    const fileSearchStoreName = await resolveStore(geminiApiKey);
    if (!fileSearchStoreName) {
      return json({ error: "The lesson index hasn't been built yet. An admin needs to press 'Sync to Fin' on the Modules page." }, 503);
    }

    // 5. Spend a prompt (atomic in the database). Fails closed: if the counter can't be read, no answer is given.
    const spend = async (uid: string, bucket: string, limit: number) => {
      const { data, error } = await db.rpc("fin_use_prompt", { p_user: uid, p_bucket: bucket, p_limit: limit });
      if (error) throw new Error(`fin_use_prompt failed: ${error.message}`);
      return data as number;
    };
    const refund = (uid: string, bucket: string) => db.rpc("fin_refund_prompt", { p_user: uid, p_bucket: bucket }).then(() => {}, (e: unknown) => console.warn("refund failed", e));

    let used = 0;
    if (budget) {
      used = await spend(user.id, budget.bucket, budget.limit);
      if (used === -1) {
        const free = tier === "free";
        return json({
          code: "limit_reached",
          error: free
            ? `You've used your ${budget.limit} free Fin questions. Unlock all lessons to keep chatting with Fin.`
            : `You've reached today's limit of ${budget.limit} questions for Fin. It resets tomorrow morning, and your lessons are still open.`,
          usage: usageOf(budget.limit),
        }, 429);
      }
    }
    if (tier !== "admin" && GLOBAL_DAILY_PROMPTS > 0) {
      const g = await spend(NIL_USER, `global:${day}`, GLOBAL_DAILY_PROMPTS);
      if (g === -1) {
        if (budget) await refund(user.id, budget.bucket);
        return json({ code: "busy", error: "Fin is very busy today and has reached its daily limit. Please try again tomorrow." }, 429);
      }
    }
    const giveBack = async () => {
      if (budget) await refund(user.id, budget.bucket);
      if (tier !== "admin" && GLOBAL_DAILY_PROMPTS > 0) await refund(NIL_USER, `global:${day}`);
    };

    // 6. Ask Gemini
    const question = currentModule
      ? `[Context: Learner is currently viewing module: ${String(currentModule).slice(0, 200)}]\n\nQuestion: ${message}`
      : message;
    // If an earlier chat has expired on Google's side, the last few turns from the browser stand in for it.
    const historyText = Array.isArray(recentMessages)
      ? recentMessages.slice(-6)
          .filter((m: any) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
          .map((m: any) => `${m.role === "user" ? "Learner" : "Fin"}: ${m.text.slice(0, 500)}`)
          .join("\n")
      : "";

      const callInteractionsApi = (model: string, useHistory: boolean) => {
      const fileTool: Record<string, unknown> = { type: "file_search", file_search_store_names: [fileSearchStoreName] };
      if (scopeFilter) fileTool.metadata_filter = scopeFilter;
      
      // Both FinLit file search AND live web search grounding
      const tools: Record<string, unknown>[] = [fileTool, { type: "web_search" }];

      const resume = !useHistory && previousInteractionId && typeof previousInteractionId === "string";
      const payload: Record<string, unknown> = {
        model,
        input: useHistory && historyText ? `Earlier in this conversation:\n${historyText}\n\n${question}` : question,
        system_instruction: SYSTEM_INSTRUCTION,
        tools,
      };
      if (resume) payload.previous_interaction_id = previousInteractionId;
      return fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": geminiApiKey, "Api-Revision": "2026-05-20" },
        body: JSON.stringify(payload),
      });
    };


    let res: Response;
    try {
      res = await callInteractionsApi(PRIMARY_MODEL, false);
      // A saved chat can expire on Google's side: carry on from the recent messages instead of failing.
      if ((res.status === 400 || res.status === 404) && previousInteractionId) {
        console.warn(`Previous interaction rejected (${res.status}); continuing from recent messages`);
        res = await callInteractionsApi(PRIMARY_MODEL, true);
      }
      if (res.status === 429 || res.status === 503) {
        console.warn(`Primary model ${PRIMARY_MODEL} returned ${res.status}, falling back to ${FALLBACK_MODEL}`);
        res = await callInteractionsApi(FALLBACK_MODEL, false);
        if ((res.status === 400 || res.status === 404) && previousInteractionId) res = await callInteractionsApi(FALLBACK_MODEL, true);
      }
    } catch (e) {
      await giveBack();
      throw e;
    }

    if (!res.ok) {
      // A failed call never costs the learner a prompt. Detail stays in the logs, not the browser.
      console.error("Gemini API error:", res.status, await res.text());
      await giveBack();
      return json({ error: "Fin is unavailable right now. You haven't been charged a question; please try again shortly." }, res.status === 429 ? 429 : 502);
    }

    const data = await res.json();
    const { text, sources } = extractReply(data);
    if (!text) { console.warn("Empty reply. Raw interaction:", JSON.stringify(data).slice(0, 2000)); await giveBack(); used = Math.max(used - 1, 0); }

    return json({
      reply: text || "I'm here to help, but I couldn't generate a complete response. Could you rephrase your question?",
      interactionId: data.id ?? null,
      sources,
      grounded: sources.length > 0,
      usage: usageOf(used),
    });
  } catch (err: unknown) {
    console.error("Error in fin-buddy function:", err);
    return json({ error: "Something went wrong." }, 500);
  }
});
