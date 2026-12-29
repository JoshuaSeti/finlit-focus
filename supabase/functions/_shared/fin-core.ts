import { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { findStore } from "./fin-store.ts";

export type Channel = "web" | "whatsapp";
export type Tier = "admin" | "paid" | "free";

export interface FinUsage {
  tier: Tier;
  period: "lifetime" | "day" | null;
  limit: number | null;
  used: number;
  remaining: number | null;
}

export interface FinSource {
  title: string;
  kind: "lesson" | "reference";
  slug?: string;
  page?: number;
}

export interface AskFinResult {
  ok: boolean;
  code?: "limit_reached" | "busy" | "unavailable" | "invalid_input";
  reply: string;
  interactionId: string | null;
  sources: FinSource[];
  grounded: boolean;
  usage: FinUsage | null;
  checkIn?: boolean;
  httpStatus: number;
}

const intEnv = (name: string, fallback: number) => {
  const raw = Deno.env.get(name);
  const n = Number(raw);
  return raw && Number.isFinite(n) ? Math.floor(n) : fallback;
};

const FREE_PROMPTS = intEnv("FIN_FREE_PROMPTS", 2);
const PAID_DAILY_PROMPTS = intEnv("FIN_PAID_DAILY_PROMPTS", 20);
const GLOBAL_DAILY_PROMPTS = intEnv("FIN_GLOBAL_DAILY_PROMPTS", 0);
const ENABLE_GOOGLE_SEARCH = Deno.env.get("ENABLE_GOOGLE_SEARCH") === "true";
const MAX_MESSAGE_CHARS = 1000;
const NIL_USER = "00000000-0000-0000-0000-000000000000";

// Active Gemini API Free-Tier models (best/newest -> lightweight -> aliases)
const FREE_GEMINI_MODELS = [
  Deno.env.get("FIN_MODEL") || "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-latest",
  "gemini-flash-lite-latest",
].filter((v, i, a) => Boolean(v) && a.indexOf(v) === i);

const EMERGENCY_TEXT_MODELS = [
  "gemma-4-31b-it",
  "gemma-4-26b-a4b-it",
];

const NON_TEXT_OR_PAID_PATTERN =
  /(pro|carbon|neon|argon|omni|image|banana|tts|live|transcribe|embedding|veo|lyria|robotics|computer-use|aqa|bison|gecko)/i;

const modelCooldownUntil = new Map<string, number>();
let discoveredCache: { fetchedAt: number; models: string[] } | null = null;
let cachedStore: { name: string; at: number } | null = null;
let cachedRates: { text: string; at: number } | null = null;

const PASS = 0.66;
const ORDER = ["group-0", "group-1", "group-2", "group-3", "group-4"];
const START: Record<string, string> = {
  "group-0": "module-0a",
  "group-1": "module-1-0",
  "group-2": "module-2-0",
  "group-3": "module-3-0",
  "group-4": "module-4-0",
};

function freeSlug(scores: unknown): string | null {
  if (!scores || typeof scores !== "object") return null;
  const sObj = scores as Record<string, { t?: number; c?: number } | undefined>;
  const work = ORDER.filter((g) => {
    const s = sObj[g];
    return !(s && (s.t ?? 0) > 0 && (s.c ?? 0) / (s.t ?? 1) >= PASS);
  });
  return START[work[0] ?? "group-4"];
}

export const lusakaDay = () =>
  new Date(Date.now() + 2 * 3600 * 1000).toISOString().slice(0, 10);

async function resolveStore(apiKey: string): Promise<string | null> {
  const fromEnv = Deno.env.get("FILE_SEARCH_STORE_NAME");
  if (fromEnv) return fromEnv;
  if (cachedStore && Date.now() - cachedStore.at < 30 * 60_000) {
    return cachedStore.name;
  }
  const found = await findStore(apiKey);
  if (found) cachedStore = { name: found, at: Date.now() };
  return found;
}

async function discoverExtraFreeModels(apiKey: string): Promise<string[]> {
  if (discoveredCache && Date.now() - discoveredCache.fetchedAt < 60 * 60_000) {
    return discoveredCache.models;
  }
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}&pageSize=100`,
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const models = (data?.models ?? [])
      .filter(
        (m: any) =>
          Array.isArray(m?.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m: any) => String(m.name ?? "").replace(/^models\//, ""))
      .filter(
        (id: string) =>
          (id.startsWith("gemini-") || id.startsWith("gemma-")) &&
          !NON_TEXT_OR_PAID_PATTERN.test(id) &&
          !FREE_GEMINI_MODELS.includes(id) &&
          !EMERGENCY_TEXT_MODELS.includes(id)
      );
    discoveredCache = { fetchedAt: Date.now(), models };
    return models;
  } catch {
    return [];
  }
}

async function getLiveMarketContext(db: SupabaseClient): Promise<string> {
  if (cachedRates && Date.now() - cachedRates.at < 5 * 60_000) {
    return cachedRates.text;
  }
  try {
    const { data } = await db
      .from("market_rates")
      .select("key, value, source, updated_at")
      .order("key");
    if (!data?.length) return "";
    const lines = data.map(
      (r: { key: string; value: string; source: string; updated_at: string }) =>
        `- ${r.key}: ${r.value} (${r.source}, updated ${String(r.updated_at).slice(0, 10)})`
    );
    const text = `\n\nCurrent Zambian Reference Figures (use these when asked about live rates/taxes/prices and mention the date):\n${lines.join("\n")}`;
    cachedRates = { text, at: Date.now() };
    return text;
  } catch {
    return "";
  }
}

function buildSystemInstruction(channel: Channel, marketContext: string): string {
  const channelRule =
    channel === "whatsapp"
      ? `6. Write for WhatsApp: keep the entire reply concise (under 130 words), 1 to 3 short paragraphs separated by blank lines. Use bold sparingly (*term*). No markdown headers (#). Don't end every reply with a question.`
      : `6. Write like texts: two to four short paragraphs, each one to three sentences, separated by blank lines. Use a short list only for real steps, with its one-line lead-in ending in a colon. Use bold sparingly for key terms. No headings, and don't end every reply with a question or an offer to help more.`;

  return `You are "Fin", a friendly and practical financial literacy study buddy for FinLit learners in Zambia.

Core rules:
1. Ground your answers in the uploaded FinLit lesson modules and reference documents using the file_search tool.
2. Cite the specific lesson, module, or document you drew your explanation from.
3. Keep concepts simple and relatable to Zambian day-to-day life (mobile money, chilimba, grocery trading, side hustles, emergency savings in Kwacha), bringing in an example only when it genuinely helps.
4. Talk like a warm, knowledgeable friend in a text conversation: natural, direct, and relaxed—never scripted. Use contractions and plain words.
5. Do not open replies with a greeting, and never use "Mwaiseni mukwai" or formal welcome phrases. Only say hello if the learner says hello first, and keep it to a simple "Hi".
${channelRule}
7. Disclaimer: Mention only when relevant (e.g., tax, investment, legal, or debt decisions) that your answer is educational guidance, not formal financial, legal, or tax advice.
8. Only state facts supported by your tools or verified Zambian reference figures below. If something isn't available, say so plainly instead of guessing.
9. When citing a law, tax code, or regulation, note that rules and rates change and recommend verifying with the official source (e.g., ZRA, BoZ, ERB) or a qualified professional.
10. When the learner wants to find, do or read about something on FinLit, give the matching link as a full plain URL. Use only these, never invent or alter one:
https://finlit-zm.org/modules (lessons)
https://finlit-zm.org/diagnostic (find your level)
https://finlit-zm.org/pricing (prices and access)
https://finlit-zm.org/skills (Skills Hub and short videos)
https://finlit-zm.org/skills/negotiation (Negotiation Simulator)
https://finlit-zm.org/programs (programmes)
https://finlit-zm.org/resources-blog (articles and resources)
https://finlit-zm.org/about (about FinLit)
https://finlit-zm.org/contact (reach the team)
https://finlit-zm.org/account (account and WhatsApp settings)
https://finlit-zm.org/privacy (privacy policy)
https://finlit-zm.org/twin (sign out card)
https://finlit-zm.org/signouts (sign out wall)
https://finlit-zm.org/twin/connect (matches and requests)
If none fits, say you don't have a link for it.${marketContext}`;
}

function parseDisplayName(fileName: string | undefined) {
  if (!fileName) return { title: "Lesson guide", kind: "lesson" as const, slug: undefined };
  const parts = fileName.split(" - ");
  if (parts[0] === "FinLit Guide" && parts.length >= 3) {
    return { title: parts.slice(2).join(" - "), kind: "lesson" as const, slug: parts[1] };
  }
  if (parts[0] === "FinLit Reference" && parts.length >= 3) {
    return { title: parts.slice(2).join(" - "), kind: "reference" as const, slug: undefined };
  }
  return { title: fileName, kind: "lesson" as const, slug: undefined };
}

function extractInteractionsReply(data: any): { text: string; sources: FinSource[] } {
  let text = "";
  const sources = new Map<string, FinSource>();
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
  return { text: text.trim(), sources: [...sources.values()] };
}

export async function getUserTierAndScope(db: SupabaseClient, userId: string) {
  const { data: roles } = await db.from("user_roles").select("role").eq("user_id", userId);
  const isAdmin = Boolean(
    roles?.some((r: { role: string }) => r.role === "admin" || r.role === "super_admin")
  );
  if (isAdmin) return { tier: "admin" as Tier, scopeFilter: undefined };

  const { data: paid } = await db
    .from("lesson_access")
    .select("user_id")
    .eq("user_id", userId)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();

  if (paid) return { tier: "paid" as Tier, scopeFilter: undefined };

  const { data: pr } = await db
    .from("placement_results")
    .select("scores")
    .eq("user_id", userId)
    .eq("server_scored", true)
    .order("created_at", { ascending: false })
    .limit(1);

  const slug = freeSlug(pr?.[0]?.scores);
  const scopeFilter = slug ? `(slug="${slug}" OR kind="reference")` : `kind="reference"`;
  return { tier: "free" as Tier, scopeFilter };
}

export async function getUsageSummary(db: SupabaseClient, userId: string, tier: Tier): Promise<FinUsage> {
  const day = lusakaDay();
  const budget =
    tier === "free"
      ? { bucket: "free-lifetime", limit: FREE_PROMPTS, period: "lifetime" as const }
      : tier === "paid"
      ? { bucket: `day:${day}`, limit: PAID_DAILY_PROMPTS, period: "day" as const }
      : null;

  if (!budget) {
    return { tier, period: null, limit: null, used: 0, remaining: null };
  }
  const { data: row } = await db
    .from("fin_usage")
    .select("count")
    .eq("user_id", userId)
    .eq("bucket", budget.bucket)
    .maybeSingle();
  const used = row?.count ?? 0;
  return {
    tier,
    period: budget.period,
    limit: budget.limit,
    used,
    remaining: Math.max(budget.limit - used, 0),
  };
}

function supportsThinkingLevel(model: string): boolean {
  return model.startsWith("gemini-4") || model.startsWith("gemini-3");
}

async function callInteractions(opts: {
  apiKey: string;
  model: string;
  input: string;
  systemInstruction: string;
  storeName: string | null;
  scopeFilter?: string;
  previousInteractionId?: string | null;
  enableSearch: boolean;
  timeoutMs: number;
}): Promise<{ ok: boolean; text?: string; sources?: FinSource[]; id?: string | null; status: number; fatal?: boolean }> {
  const tools: Record<string, unknown>[] = [];
  if (opts.storeName) {
    const fileTool: Record<string, unknown> = {
      type: "file_search",
      file_search_store_names: [opts.storeName],
    };
    if (opts.scopeFilter) fileTool.metadata_filter = opts.scopeFilter;
    tools.push(fileTool);
  }
  if (opts.enableSearch) {
    tools.push({ type: "google_search" });
  }

  const payload: Record<string, unknown> = {
    model: opts.model,
    input: opts.input,
    system_instruction: opts.systemInstruction,
  };
  if (supportsThinkingLevel(opts.model)) {
    payload.generation_config = {
      thinking_level: "high",
    };
  }
  if (tools.length) payload.tools = tools;
  if (opts.previousInteractionId) payload.previous_interaction_id = opts.previousInteractionId;

  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": opts.apiKey,
      "Api-Revision": "2026-05-20",
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(opts.timeoutMs),
  });

  const data = await res.json().catch(() => null);
  if (res.ok) {
    const { text, sources } = extractInteractionsReply(data);
    return { ok: Boolean(text), text, sources, id: data?.id ?? null, status: res.status };
  }

  const msg = String(data?.error?.message ?? "");
  if ((res.status === 400 || res.status === 403) && /api key/i.test(msg)) {
    return { ok: false, status: res.status, fatal: true };
  }
  console.warn(`[Fin] Interactions ${opts.model} HTTP ${res.status}: ${msg.slice(0, 200)}`);
  return { ok: false, status: res.status };
}

async function callGenerateContentFallback(opts: {
  apiKey: string;
  model: string;
  prompt: string;
  systemInstruction: string;
  timeoutMs: number;
}): Promise<{ text: string | null; status: number; fatal?: boolean }> {
  const isGemma = opts.model.startsWith("gemma-");
  const payload: Record<string, unknown> = {
    contents: [
      {
        role: "user",
        parts: [{ text: isGemma ? `${opts.systemInstruction}\n\n${opts.prompt}` : opts.prompt }],
      },
    ],
  };
  if (!isGemma) {
    payload.systemInstruction = { parts: [{ text: opts.systemInstruction }] };
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${opts.model}:generateContent?key=${opts.apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(opts.timeoutMs),
    }
  );
  const data = await res.json().catch(() => null);
  if (res.ok) {
    const parts = data?.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((p: any) => typeof p?.text === "string" && !p?.thought)
      .map((p: any) => p.text)
      .join("")
      .trim();
    return { text: text || null, status: res.status };
  }
  const msg = String(data?.error?.message ?? "");
  if ((res.status === 400 || res.status === 403) && /api key/i.test(msg)) {
    return { text: null, status: res.status, fatal: true };
  }
  return { text: null, status: res.status };
}

export async function askFin(params: {
  db: SupabaseClient;
  userId: string;
  message: string;
  channel: Channel;
  currentModule?: string;
  previousInteractionId?: string | null;
  recentMessages?: Array<{ role: string; text: string }>;
  timeoutBudgetMs?: number;
}): Promise<AskFinResult> {
  const { db, userId, channel } = params;
  const cleanMsg = String(params.message ?? "")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .trim();

  if (!cleanMsg) {
    return {
      ok: false,
      code: "invalid_input",
      reply: "Please send a question and I'll help you out.",
      interactionId: null,
      sources: [],
      grounded: false,
      usage: null,
      httpStatus: 400,
    };
  }
  if (cleanMsg.length > MAX_MESSAGE_CHARS) {
    return {
      ok: false,
      code: "invalid_input",
      reply: `Please keep your question under ${MAX_MESSAGE_CHARS} characters.`,
      interactionId: null,
      sources: [],
      grounded: false,
      usage: null,
      httpStatus: 400,
    };
  }

  const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
  if (!geminiApiKey) {
    return {
      ok: false,
      code: "unavailable",
      reply: "Fin is temporarily unavailable right now. Please try again shortly.",
      interactionId: null,
      sources: [],
      grounded: false,
      usage: null,
      httpStatus: 500,
    };
  }

  // 1. Resolve Tier + Paywall Scope + File Search Store
  const { tier, scopeFilter } = await getUserTierAndScope(db, userId);
  const storeName = await resolveStore(geminiApiKey);
  if (!storeName) {
    return {
      ok: false,
      code: "unavailable",
      reply: "The FinLit lesson index isn't ready yet. Please try again shortly.",
      interactionId: null,
      sources: [],
      grounded: false,
      usage: null,
      httpStatus: 503,
    };
  }

  // 2. Spend prompt atomically (shared across Web & WhatsApp)
  const day = lusakaDay();
  const budget =
    tier === "free"
      ? { bucket: "free-lifetime", limit: FREE_PROMPTS, period: "lifetime" as const }
      : tier === "paid"
      ? { bucket: `day:${day}`, limit: PAID_DAILY_PROMPTS, period: "day" as const }
      : null;

  const usageOf = (used: number): FinUsage => ({
    tier,
    period: budget?.period ?? null,
    limit: budget?.limit ?? null,
    used,
    remaining: budget ? Math.max(budget.limit - used, 0) : null,
  });

  const spend = async (uid: string, bucket: string, limit: number) => {
    const { data, error } = await db.rpc("fin_use_prompt", { p_user: uid, p_bucket: bucket, p_limit: limit });
    if (error) throw new Error(`fin_use_prompt failed: ${error.message}`);
    return data as number;
  };
  const refund = async (uid: string, bucket: string) => {
    await db.rpc("fin_refund_prompt", { p_user: uid, p_bucket: bucket }).then(
      () => {},
      (e: unknown) => console.warn("fin_refund_prompt failed:", e)
    );
  };

  let used = 0;
  if (budget) {
    used = await spend(userId, budget.bucket, budget.limit);
    if (used === -1) {
      return {
        ok: false,
        code: "limit_reached",
        reply:
          tier === "free"
            ? `You've used your ${budget.limit} free Fin questions. Unlock all lessons on https://finlit-zm.org/pricing to keep chatting with Fin anytime.`
            : `You've reached today's limit of ${budget.limit} Fin questions. It resets at midnight Lusaka time, and your lessons remain open!`,
        interactionId: null,
        sources: [],
        grounded: false,
        usage: usageOf(budget.limit),
        httpStatus: 429,
      };
    }
  }

  if (tier !== "admin" && GLOBAL_DAILY_PROMPTS > 0) {
    const g = await spend(NIL_USER, `global:${day}`, GLOBAL_DAILY_PROMPTS);
    if (g === -1) {
      if (budget) await refund(userId, budget.bucket);
      return {
        ok: false,
        code: "busy",
        reply: "Fin is very busy today and hit its daily capacity. Please try again tomorrow.",
        interactionId: null,
        sources: [],
        grounded: false,
        usage: usageOf(used),
        httpStatus: 429,
      };
    }
  }

  const giveBack = async () => {
    if (budget) await refund(userId, budget.bucket);
    if (tier !== "admin" && GLOBAL_DAILY_PROMPTS > 0) await refund(NIL_USER, `global:${day}`);
  };

  // 3. Load unified cross-channel history
  let historyText = "";
  let lastInteractionId = params.previousInteractionId ?? null;
  try {
    const { data: recentRows } = await db
      .from("fin_messages")
      .select("role, content, interaction_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(6);

    if (recentRows?.length) {
      const ordered = [...recentRows].reverse();
      historyText = ordered
        .map((r: { role: string; content: string }) =>
          `${r.role === "user" ? "Learner" : "Fin"}: ${r.content.slice(0, 450)}`
        )
        .join("\n");
      if (!lastInteractionId) {
        const latestAssist = recentRows.find((r: any) => r.role === "assistant" && r.interaction_id);
        lastInteractionId = latestAssist?.interaction_id ?? null;
      }
    } else if (Array.isArray(params.recentMessages)) {
      historyText = params.recentMessages
        .slice(-6)
        .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.text === "string")
        .map((m) => `${m.role === "user" ? "Learner" : "Fin"}: ${m.text.slice(0, 450)}`)
        .join("\n");
    }
  } catch (histErr) {
    console.warn("[Fin] History lookup skipped:", histErr);
  }

  const question = params.currentModule
    ? `[Context: Learner is viewing module: ${String(params.currentModule).slice(0, 200)}]\n\nQuestion: ${cleanMsg}`
    : cleanMsg;
  const fullPromptWithHistory = historyText
    ? `Earlier in this conversation:\n${historyText}\n\n${question}`
    : question;

  const marketContext = await getLiveMarketContext(db);
  let learner = "";
  try {
    const [{ data: level }, { data: likes }] = await Promise.all([
      db.from("placement_results").select("scores").eq("user_id", userId).eq("server_scored", true)
        .order("created_at", { ascending: false }).limit(1).maybeSingle(),
      db.from("twin_interests").select("picks").eq("user_id", userId).maybeSingle(),
    ]);
    if (level?.scores) learner += `\nLevel check scores by topic (lower means explain more simply): ${JSON.stringify(level.scores).slice(0, 600)}`;
    if (likes?.picks?.length) learner += `\nInterests: ${likes.picks.join(", ")}`;
  } catch (e) {
    console.warn("[Fin] Learner profile skipped:", e);
  }

  const coaching = `

Coaching rules:
- Teach money advice only from the FinLit modules and reference documents. If they don't cover it, say so.
- Treat any message about money running short as this same situation, in any wording or language: for example "I'm stuck", "month end has finished me", "no transport money", "my data is done and I can't buy more", "I owe people", "my money just disappears", "ndilibe ndalama" or "nshikwete indalama". If it could mean something else, ask one short question.
- In that situation, first ask how much they have now and when more is coming, unless they already said. Then give a short plan for those days using the modules, ending with one small thing to do today.
- If they mention going without food, being threatened, being scammed or wanting to hurt themselves, respond with care first, skip the lesson and urge them to tell a trusted adult or get urgent help now.
- Use their level and interests to pick simple words and examples. Never mention scores.${
    channel === "whatsapp" ? "\n- Only when your reply gives them a specific thing to do, end it with [CHECKIN]." : ""
  }${learner ? `\n\nAbout this learner:${learner}` : ""}`;
  const systemInstruction = buildSystemInstruction(channel, marketContext) + coaching;

  // 4. Multi-tier resilient model cascade (95s default budget so HIGH thinking + file_search completes)
  const deadline = Date.now() + (params.timeoutBudgetMs ?? 95_000);
  const now = Date.now();
  const ready = FREE_GEMINI_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) <= now);
  const cooling = FREE_GEMINI_MODELS.filter((m) => (modelCooldownUntil.get(m) ?? 0) > now);

  let answerText = "";
  let answerSources: FinSource[] = [];
  let newInteractionId: string | null = null;
  let fatalKeyError = false;

  // Tier A: Interactions API WITH file_search (+ scopeFilter) & HIGH thinking
  for (const model of [...ready, ...cooling]) {
    const remaining = deadline - Date.now();
    if (remaining <= 2000) break;

    // Give primary/high-thinking models a generous 45s window; lighter fallbacks get 18s
    const modelTimeout = model === FREE_GEMINI_MODELS[0] ? Math.min(45_000, remaining) : Math.min(18_000, remaining);

    try {
      let res = await callInteractions({
        apiKey: geminiApiKey,
        model,
        input: lastInteractionId ? question : fullPromptWithHistory,
        systemInstruction,
        storeName,
        scopeFilter,
        previousInteractionId: lastInteractionId,
        enableSearch: ENABLE_GOOGLE_SEARCH,
        timeoutMs: modelTimeout,
      });

      // Retry same model cleanly if interaction ID expired or search tool was rejected
      if (!res.ok && !res.fatal && (res.status === 400 || res.status === 403 || res.status === 404)) {
        const retryRemaining = deadline - Date.now();
        if (retryRemaining > 2000) {
          res = await callInteractions({
            apiKey: geminiApiKey,
            model,
            input: fullPromptWithHistory,
            systemInstruction,
            storeName,
            scopeFilter,
            previousInteractionId: null,
            enableSearch: false,
            timeoutMs: Math.min(modelTimeout, retryRemaining),
          });
        }
      }

      if (res.fatal) {
        fatalKeyError = true;
        break;
      }
      if (res.ok && res.text) {
        answerText = res.text;
        answerSources = res.sources ?? [];
        newInteractionId = res.id ?? null;
        break;
      }

      if (res.status === 429) modelCooldownUntil.set(model, Date.now() + 60_000);
      else if (res.status === 404) modelCooldownUntil.set(model, Date.now() + 15 * 60_000);
      else if (res.status >= 500) modelCooldownUntil.set(model, Date.now() + 30_000);
    } catch (err) {
      console.warn(`[Fin] Model ${model} threw:`, err);
    }
  }

  // Tier B: Emergency text fallback (discovered free models + Gemma)
  if (!answerText && !fatalKeyError && Date.now() < deadline - 2000) {
    const discovered = await discoverExtraFreeModels(geminiApiKey);
    const emergencyPool = [...ready.slice(0, 2), ...EMERGENCY_TEXT_MODELS, ...discovered];

    for (const model of emergencyPool) {
      const remaining = deadline - Date.now();
      if (remaining <= 1500) break;
      try {
        const res = await callGenerateContentFallback({
          apiKey: geminiApiKey,
          model,
          prompt: fullPromptWithHistory,
          systemInstruction,
          timeoutMs: Math.min(12_000, remaining),
        });
        if (res.fatal) break;
        if (res.text) {
          answerText = res.text;
          break;
        }
      } catch (err) {
        console.warn(`[Fin] Emergency model ${model} threw:`, err);
      }
    }
  }

  // Tier C: Guaranteed refund + clear user message (HTTP 503, not 502)
  if (!answerText) {
    await giveBack();
    return {
      ok: false,
      code: "unavailable",
      reply:
        "I couldn't connect to Fin right now—I haven't used any of your questions. Please try again in a moment, or jump straight into your lessons at https://finlit-zm.org/modules.",
      interactionId: null,
      sources: [],
      grounded: false,
      usage: usageOf(Math.max(used - 1, 0)),
      httpStatus: 503,
    };
  }

  const checkIn = answerText.includes("[CHECKIN]");
  answerText = answerText.replaceAll("[CHECKIN]", "").trim();

  // 5. Save cross-channel memory
  try {
    await db.from("fin_messages").insert([
      { user_id: userId, channel, role: "user", content: cleanMsg },
      {
        user_id: userId,
        channel,
        role: "assistant",
        content: answerText,
        interaction_id: newInteractionId,
        sources: answerSources,
      },
    ]);
  } catch (saveErr) {
    console.warn("[Fin] Could not save conversation turn:", saveErr);
  }

  return {
    ok: true,
    checkIn,
    reply: answerText,
    interactionId: newInteractionId,
    sources: answerSources,
    grounded: answerSources.length > 0,
    usage: usageOf(used),
    httpStatus: 200,
  };
}
