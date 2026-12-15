// Turns what we know about a learner (their streak, the module they are partway through, their last quiz score,
// how long they've been away) into wording that sounds like it was written for them.
// Pure functions only: no network and no AI, so it is free, instant and the same every time.

export type Variants = Record<string, string[]>;
export type Vars = Record<string, string>;

const DAY = 86400_000;

// Built-in wording, used only if every wording of a kind has been switched off or deleted in the admin panel.
// Each one is a complete message: what you see here is exactly what gets sent.
export const FALLBACK: Record<string, string[]> = {
  learning: ['Hi {first_name}, got 3 minutes? One lesson and you\'re done for today.\n\nfinlit-zm.org\n\nSend a 👍 and I\'ll nudge you again tomorrow. STOP to opt out.'],
  streak: ['{first_name}, your {streak_days}-day streak needs today\'s lesson. About 3 minutes.\n\nfinlit-zm.org\n\nSend a 👍 to keep these coming. STOP to opt out.'],
  subscribe: ['Hi {first_name}, the free lessons are just the start. All of FinLit is K20 a month.\n\nfinlit-zm.org\n\nSend a 👍 to keep hearing from me. STOP to opt out.'],
  keepalive: ['Nice one today, {first_name}.\n\nSend a 👍 and I\'ll see you tomorrow.'],
  comeback: ['{first_name}, it\'s been a few days. One short lesson gets you back in.\n\nfinlit-zm.org\n\nSend a 👍 and I\'ll check in tomorrow. STOP to opt out.'],
  lapsed: ['{first_name}, no guilt. One tiny lesson and you\'re back whenever you\'re ready.\n\nfinlit-zm.org\n\nReply and I\'ll keep checking in. STOP to opt out.'],
};

// Placeholders that come from the learner's own activity. A wording that uses one is only sent to people we have it for.
export const PERSONAL_KEYS = ['module', 'percent', 'sections_left', 'last_module', 'score', 'days_away', 'best_streak', 'part_of_day'];

const placeholders = (t: string) => Array.from(t.matchAll(/\{(\w+)\}/g)).map((m) => m[1]);
export const fill = (t: string, v: Vars) => t.replace(/\{(\w+)\}/g, (_m, k: string) => v[k] ?? '');

const hashOf = (s: string) => {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return h;
};

/**
 * Choose today's wording for this person.
 *  1. Drop wordings that need something we don't know about them (no module in progress -> no "{module}" lines).
 *  2. Rotate through what's left day by day, offset per person so neighbours don't all get the same line.
 * Personality comes from how the messages are written, not from reading out numbers, so nothing is favoured for using data.
 */
export function pick(variants: Variants, kind: string, phone: string, dayNumber: number, vars: Vars): string {
  const canUse = (t: string) => placeholders(t).every((k) => k === 'link' || (vars[k] ?? '') !== '');
  const configured = variants[kind]?.length ? variants[kind] : FALLBACK[kind];
  let usable = configured.filter(canUse);
  if (!usable.length) usable = FALLBACK[kind].filter(canUse);
  if (!usable.length) usable = FALLBACK[kind];
  return usable[(dayNumber + hashOf(phone)) % usable.length];
}

export type MessageKind = 'learning' | 'streak' | 'subscribe' | 'keepalive' | 'comeback' | 'lapsed';

/**
 * The message is sent exactly as written, with {first_name} and the other details filled in.
 * Nothing is added to the end: the link and the "reply 👍 / STOP" line are part of each message, written by you, so every message can differ.
 */
export function compose(variants: Variants, kind: MessageKind, phone: string, dayNumber: number, vars: Vars, link: string): string {
  return fill(pick(variants, kind, phone, dayNumber, vars), { ...vars, link }).trim();
}

export interface ProgressRow {
  module_slug: string;
  progress: number | null;
  sections_done: number | null;
  sections_total: number | null;
  quiz_correct: number | null;
  quiz_total: number | null;
  completed_at: string | null;
}
export interface StreakRow {
  current_streak: number | null;
  longest_streak: number | null;
  last_active_date: string | null;
  usual_hour: number | null;
}

/** progressRows must be newest-first. `today` is the Lusaka date as YYYY-MM-DD. */
export function personalVars(progressRows: ProgressRow[], titleOf: Map<string, string>, s: StreakRow | undefined, studyHour: number, today: string, now = Date.now()): Vars {
  const pct = (r: ProgressRow) => {
    if ((r.sections_total ?? 0) > 0) return Math.round(((r.sections_done ?? 0) / (r.sections_total as number)) * 100);
    const p = Number(r.progress ?? 0);
    return Math.max(0, Math.min(100, Math.round(p <= 1 ? p * 100 : p)));
  };
  const current = progressRows.find((r) => !r.completed_at && pct(r) > 0 && pct(r) < 100 && titleOf.has(r.module_slug));
  const done = progressRows
    .filter((r) => r.completed_at && titleOf.has(r.module_slug) && now - Date.parse(r.completed_at) < 30 * DAY)
    .sort((a, b) => Date.parse(b.completed_at as string) - Date.parse(a.completed_at as string))[0];

  const left = current && (current.sections_total ?? 0) > (current.sections_done ?? 0) ? (current.sections_total as number) - (current.sections_done ?? 0) : 0;
  const lastActive = s?.last_active_date ? Date.parse(s.last_active_date) : 0;
  const away = lastActive ? Math.floor((Date.parse(today) - lastActive) / DAY) : 0;
  const longest = s?.longest_streak ?? 0;
  const cur = s?.current_streak ?? 0;

  return {
    module: current ? titleOf.get(current.module_slug) ?? '' : '',
    percent: current ? String(pct(current)) : '',
    sections_left: left > 0 ? `${left} ${left === 1 ? 'section' : 'sections'}` : '',
    last_module: done ? titleOf.get(done.module_slug) ?? '' : '',
    score: done && (done.quiz_total ?? 0) > 0 ? String(Math.round(((done.quiz_correct ?? 0) / (done.quiz_total as number)) * 100)) : '',
    days_away: away >= 2 ? String(away) : '',
    best_streak: longest > cur && longest >= 3 ? String(longest) : '',
    part_of_day: s?.usual_hour == null ? '' : studyHour < 12 ? 'morning' : studyHour < 17 ? 'afternoon' : 'evening',
  };
}
