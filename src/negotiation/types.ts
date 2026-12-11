export type Dir = 1 | -1;

/** One thing being negotiated. options are the allowed values, ascending. */
export interface Issue {
  id: string; label: string; unit?: string;
  options: number[]; optionLabels?: string[];
  /** 1 = higher is better for that side, -1 = lower is better */
  learnerDir: Dir; counterDir: Dir;
  /** importance to each side, 0..1; each side's weights must sum to 1 */
  wLearner: number; wCounter: number;
  main?: boolean;
}
export type Offer = Record<string, number>;

export interface Criterion { id: string; label: string; strength: number; text: string }
export type QuestionType = 'calibrated' | 'closed' | 'accusing';
export interface Question { id: string; text: string; type: QuestionType; topic: string }
export interface Fact {
  id: string; topic: string; text: string; learnerNote: string;
  minTrust: number; viaClosed?: boolean; mirrorable?: boolean; viaLabel?: string;
  /** fraction of the acceptance gap this knowledge lets the learner close, once they use it in a trade or criterion */
  thresholdDrop?: number;
}
export interface Tactic { id: string; atProgress: number; kind: string; line: string; isBluff: boolean; truth?: string; revealsFact?: string }
export interface Label { id: string; text: string; feeling: string }
export interface PrepAction { id: string; label: string; grantsCriterion?: string; grantsFact?: string; revealsBatna?: boolean }

export interface Counterpart {
  name: string; role: string; persona: string;
  firmness: number;        // 0..1, higher = concedes slower
  anchorPull: number;      // 0..1, how much a first offer pulls their position
  trustStart: number; tensionStart: number;
  feeling: string;         // the real feeling underneath, matched by a correct label
  openingLine: string;
  acceptLine?: string; walkLine?: string; breakdownLine?: string; finalLine?: string;
}
export interface Scenario {
  id: string; title: string; level: 1 | 2 | 3 | 4 | 5;
  tracks: string[]; modules: string[]; principles: string[];
  setup: string; yourGoal: string;
  counterpart: Counterpart;
  issues: Issue[];
  mainIssue: string;
  learnerBatnaOffer: Offer; counterTargetOffer: Offer; counterReserveOffer: Offer; learnerTargetOffer: Offer;
  batnaText: string;
  patienceTotal: number;
  prepLimit: number; prep: PrepAction[];
  criteria: Criterion[]; questions: Question[]; facts: Fact[]; tactics: Tactic[]; labels: Label[];
  teaching: { keyInsight: string; hiddenOpportunity: string; commonMistakes: string[] };
  /** the drills to suggest when a skill badge is missed */
  /** overrides the utility computed from learnerBatnaOffer (used when walking away has a relationship cost) */
  learnerWalkUtility?: number;
  noValidDeal?: boolean;
}

export type Move =
  | { t: 'prep_pick'; id: string }
  | { t: 'set_limits'; walkMain: number; targetMain: number }
  | { t: 'ask'; id: string }
  | { t: 'label'; id: string }
  | { t: 'mirror' }
  | { t: 'cite'; id: string }
  | { t: 'offer'; offer: Offer }
  | { t: 'trade'; giveIssue: string; giveSteps: number; getIssue: string; getSteps: number }
  | { t: 'tactic_response'; r: 'give_in' | 'test_it' | 'name_it' | 'take_a_break' }
  | { t: 'use_alternative' }
  | { t: 'bluff_alternative' }
  | { t: 'pause' }
  | { t: 'accept' }
  | { t: 'walk_away' };

export interface LogEntry { n: number; move: Move; note: string; trust: number; tension: number; position: Offer }
export interface State {
  scenarioId: string;
  phase: 'prep' | 'play' | 'done';
  patienceUsed: number;
  trust: number; tension: number; maxTension: number;
  position: Offer;               // what the counterpart currently says they want
  lastLearnerOffer?: Offer;
  offersMade: number;
  prepPicks: string[]; limits?: { walkMain: number; targetMain: number };
  criteriaOwned: string[]; criteriaCited: string[];
  factsLearned: string[]; batnaKnown: boolean; batnaUsed: boolean; bluffed: boolean; bluffCaught: boolean;
  questionsAsked: { id: string; type: string; topic: string }[];
  labelsUsed: { id: string; correct: boolean }[]; mirrors: number;
  tradesMade: number; goodTrades: number;
  pendingTactic?: string; tacticsSeen: string[]; tacticResults: Record<string, 'resisted' | 'gave_in' | 'adapted' | 'ignored'>;
  aMod: number;                  // accumulated change to acceptance threshold, as a fraction of the gap (positive = easier for learner)
  anchored: boolean;
  provisional?: Offer;
  outcome?: { kind: 'deal' | 'walk' | 'breakdown' | 'timeout_walk'; deal?: Offer };
  log: LogEntry[];
}
export interface GameEvent { speaker: 'counterpart' | 'coach' | 'system' | 'you'; text: string; tag?: string }
export interface Result {
  outcome: 'deal' | 'walk' | 'breakdown';
  dealOffer?: Offer; learnerUtility?: number; bestPossible?: number; walkAway: number;
  value: number; relationship: number; process: number; total: number; stars: 1 | 2 | 3 | 4 | 5;
  badges: { id: string; label: string; earned: boolean; points: number; drill: string }[];
  leftOnTable: number; noDealWasRight: boolean;
  unlearnedFacts: string[]; bestDeal?: Offer;
}
