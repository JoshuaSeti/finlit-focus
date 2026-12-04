export const PASS = 0.66;
export const PLACEMENT_KEY = 'finlit-placement';

export type GroupId = 'group-0' | 'group-1' | 'group-2' | 'group-3' | 'group-4';
export const ORDER: GroupId[] = ['group-0', 'group-1', 'group-2', 'group-3', 'group-4'];

export const GROUPS: Record<GroupId, { n: string; name: string; category: string; mod: string; slug: string; icon: string }> = {
  'group-0': { n: '00', name: 'Foundations', category: 'Foundations', mod: 'Foundations & Introduction to Mobile Money', slug: 'module-0a', icon: '🌱' },
  'group-1': { n: '01', name: 'Foundational Skills', category: 'Level 1', mod: 'Income, Budgeting & Goal Setting', slug: 'module-1-0', icon: '💵' },
  'group-2': { n: '02', name: 'Building & Protecting Wealth', category: 'Level 2', mod: 'Risk Management and Insurance', slug: 'module-2-0', icon: '☂️' },
  'group-3': { n: '03', name: 'Advanced & Modern Finance', category: 'Level 3', mod: 'Taxation and Financial Planning', slug: 'module-3-0', icon: '📋' },
  'group-4': { n: '04', name: 'Long-Term Security', category: 'Level 4', mod: 'Retirement and Estate Planning', slug: 'module-4-0', icon: '🌇' },
};

export type TraitKey = 'IMP' | 'GEN' | 'SCM' | 'RSK' | 'PLN' | 'SAV';

export interface TraitInfo {
  name: string;
  tagline: string;
  max: number;
}

export const TRAIT_DEFS: Record<TraitKey, TraitInfo> = {
  IMP: { name: 'Impulse Spending', tagline: 'Tendency to spend on immediate wants', max: 26 },
  GEN: { name: 'Generosity & Family', tagline: 'Commitment to supporting relatives and community', max: 20 },
  SCM: { name: 'Scam Susceptibility', tagline: 'Vulnerability to high-yield promises', max: 7 },
  RSK: { name: 'Risk Tolerance', tagline: 'Willingness to take financial chances', max: 10 },
  PLN: { name: 'Planning & Discipline', tagline: 'Habit of budgeting, tracking, and buffering', max: 34 },
  SAV: { name: 'Saving & Preservation', tagline: 'Drive to hold reserves and accumulate assets', max: 25 },
};

export interface Archetype {
  id: string;
  title: string;
  tagline: string;
  focus: string;
  avatar: string;
}

export const ARCHETYPES: Record<string, Archetype> = {
  spender: { id: 'spender', title: 'The Spender', tagline: 'Lives for today', focus: 'Mastering delayed gratification and creating a cash reserve buffer', avatar: '🛍️' },
  giver: { id: 'giver', title: 'The Giver', tagline: 'Big heart, heavy load', focus: 'Setting healthy financial boundaries while maintaining sustainable generosity', avatar: '🤝' },
  target: { id: 'target', title: 'The Target', tagline: 'Trusting and optimistic', focus: 'Due diligence, verifying regulatory licenses, and scam recognition', avatar: '🎯' },
  hustler: { id: 'hustler', title: 'The Hustler', tagline: 'Bold entrepreneur', focus: 'Managing downside risk, avoiding debt traps, and separating business cash', avatar: '⚡' },
  planner: { id: 'planner', title: 'The Planner', tagline: 'Disciplined and orderly', focus: 'Putting savings to work against inflation and seizing calculated risks', avatar: '📊' },
  saver: { id: 'saver', title: 'The Saver', tagline: 'Cautious wealth preserver', focus: 'Beating inflation through investment instead of keeping idle cash', avatar: '🛡️' },
  balanced: { id: 'balanced', title: 'The Balanced', tagline: 'Steady and adaptable', focus: 'Sharpening advanced wealth-building and long-term security', avatar: '⚖️' },
};

export interface Situation {
  id: string;
  title: string;
  subtitle: string;
  cash: number;
  income: number;
  obligations: number;
}

export const SITUATIONS: Situation[] = [
  { id: 'student', title: 'Student on Allowance', subtitle: 'Living on an allowance or stipend', cash: 300, income: 400, obligations: 0 },
  { id: 'employee', title: 'First Job or Employee', subtitle: 'Steady monthly salary with essential living costs', cash: 2500, income: 4000, obligations: 1500 },
  { id: 'trader', title: 'Small Trader / Own Business', subtitle: 'Variable cashflow from merchandise and sales', cash: 6000, income: 5500, obligations: 2000 },
  { id: 'family', title: 'Supporting a Family', subtitle: 'Covering rent, food, school fees, and relatives', cash: 3500, income: 5000, obligations: 3500 },
  { id: 'piecework', title: 'Between Jobs / Piecework', subtitle: 'Occasional gigs and daily day jobs', cash: 500, income: 800, obligations: 500 },
];

export interface PlacementSessionQuestion {
  key: string;
  stage: 'scenario' | 'allocation' | 'reality';
  prompt: string;
  options: string[];
}

export interface PlacementSessionPayload {
  session_id: string;
  questions: PlacementSessionQuestion[];
}

export type Scores = Record<GroupId, { c: number; t: number }>;
export type Placement = { scores: Scores; ts: number };

export const isStrong = (s?: { c: number; t: number }) => !!s && s.t > 0 && s.c / s.t >= PASS;

export function roadmap(scores: Scores) {
  let work = ORDER.filter((g) => !isStrong(scores[g]));
  const allStrong = work.length === 0;
  if (allStrong) work = ['group-4'];
  const strong = ORDER.filter((g) => !work.includes(g));
  return { work, strong, allStrong, order: [...work, ...strong], start: work[0] };
}

export function loadLocal(): Placement | null {
  try {
    const p = JSON.parse(localStorage.getItem(PLACEMENT_KEY) || 'null');
    return p && p.phases ? { scores: p.phases, ts: p.ts } : p && p.scores ? p : null;
  } catch { return null; }
}

export function saveLocal(p: Placement) {
  try { localStorage.setItem(PLACEMENT_KEY, JSON.stringify({ v: 2, ts: p.ts, phases: p.scores })); } catch { /* ignore */ }
}

export function freeSlug(scores: Scores | null | undefined): string {
  return scores ? GROUPS[roadmap(scores).start].slug : GROUPS['group-0'].slug;
}

export function normalizeZmPhone(input: string): string | null {
  const d = input.replace(/\D/g, '');
  const local = d.startsWith('260') ? d.slice(3) : d.startsWith('0') ? d.slice(1) : d;
  return /^[79]\d{8}$/.test(local) ? `260${local}` : null;
}

export interface CharacterResult {
  situation: Situation;
  startingCash: number;
  monthlyIncome: number;
  monthlyObligations: number;
  startingDebt: number;
  rawTraits: Record<TraitKey, number>;
  normalizedTraits: Record<TraitKey, number>;
  archetype: Archetype;
}

export function computeCharacterResult(
  situation: Situation,
  rawTraits: Record<TraitKey, number>,
  hasDebtFlag: boolean
): CharacterResult {
  const normalizedTraits: Record<TraitKey, number> = {
    IMP: Math.min(10, Math.round((rawTraits.IMP / TRAIT_DEFS.IMP.max) * 10)),
    GEN: Math.min(10, Math.round((rawTraits.GEN / TRAIT_DEFS.GEN.max) * 10)),
    SCM: Math.min(10, Math.round((rawTraits.SCM / TRAIT_DEFS.SCM.max) * 10)),
    RSK: Math.min(10, Math.round((rawTraits.RSK / TRAIT_DEFS.RSK.max) * 10)),
    PLN: Math.min(10, Math.round((rawTraits.PLN / TRAIT_DEFS.PLN.max) * 10)),
    SAV: Math.min(10, Math.round((rawTraits.SAV / TRAIT_DEFS.SAV.max) * 10)),
  };

  const traitPriority: TraitKey[] = ['IMP', 'GEN', 'SCM', 'RSK', 'PLN', 'SAV'];
  let topTrait: TraitKey | null = null;
  let topScore = 6; // Must be > 6 to be an archetype

  for (const t of traitPriority) {
    if (normalizedTraits[t] > topScore) {
      topScore = normalizedTraits[t];
      topTrait = t;
    }
  }

  let archetype: Archetype = ARCHETYPES.balanced;
  if (topTrait === 'IMP') archetype = ARCHETYPES.spender;
  else if (topTrait === 'GEN') archetype = ARCHETYPES.giver;
  else if (topTrait === 'SCM') archetype = ARCHETYPES.target;
  else if (topTrait === 'RSK') archetype = ARCHETYPES.hustler;
  else if (topTrait === 'PLN') archetype = ARCHETYPES.planner;
  else if (topTrait === 'SAV') archetype = ARCHETYPES.saver;

  return {
    situation,
    startingCash: situation.cash,
    monthlyIncome: situation.income,
    monthlyObligations: situation.obligations,
    startingDebt: hasDebtFlag ? 500 : 0,
    rawTraits,
    normalizedTraits,
    archetype,
  };
}
