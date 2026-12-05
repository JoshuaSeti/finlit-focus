export type LifeSituation = 'unemployed' | 'student' | 'employed' | 'informal' | 'piecework';

export type SimulatorToolType =
  | 'character_naming'
  | 'emergency_buffer'
  | 'budget_allocator'
  | 'rate_negotiation'
  | 'debt_avalanche'
  | 'inventory_pricing'
  | 'investment_picker';

export interface StoryChoice {
  id: string;
  label: string;
  reflection: string;
  mentorScore: number;
}

export interface StoryBeat {
  beatIndex: number;
  prompt: string;
  choices: StoryChoice[];
}

export interface SituationVariant {
  scenario: string;
  toolConfig?: Record<string, unknown>;
  successDebrief?: string;
  failureDebrief?: string;
}

export interface SimulatorMilestone {
  id: string;
  requiredLessonSlug: string; // e.g. "module-0a", "module-1-0"
  phase: number;
  phaseTitle: string;
  chapterTitle: string;
  chapterSubtitle: string;
  toolRequired?: SimulatorToolType;
  toolLabel?: string;
  toolDescription?: string;
  defaultStory: {
    protegeName: string;
    beats: StoryBeat[];
  };
  bySituation?: Partial<Record<LifeSituation, SituationVariant>>;
}

export interface ProtegeState {
  id: string;
  learnerId: string;
  name: string;
  avatarUrl?: string;
  archetypeTitle: string;
  cashKwacha: number;
  netWorthKwacha: number;
  debtKwacha: number;
  stressScore: number; // 0 to 100
  reputationScore: number; // 0 to 100
  currentMilestoneId: string;
}
