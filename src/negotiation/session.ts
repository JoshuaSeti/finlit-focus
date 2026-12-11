import type { Scenario, State, Move, GameEvent, Result } from './types';
import { newState, applyMove, score, coachHint, availableMoves, mood, thresholds } from './engine';

export type Mode = 'coached' | 'practice' | 'real';

/**
 * One negotiation attempt. Keeps history so the learner can rewind, and keeps the full move list
 * so the server can replay the attempt with the same engine and confirm the result.
 */
export class NegotiationSession {
  readonly scenario: Scenario;
  readonly mode: Mode;
  private states: State[] = [];
  private moveList: Move[] = [];
  private eventLog: GameEvent[][] = [];
  hintsUsed = 0;
  rewinds = 0;

  constructor(scenario: Scenario, mode: Mode = 'coached') {
    this.scenario = scenario; this.mode = mode; this.states = [newState(scenario)];
  }
  get state(): State { return this.states[this.states.length - 1]; }
  get moves(): Move[] { return [...this.moveList]; }
  get events(): GameEvent[] { return this.eventLog.flat(); }

  /** Apply a move. Returns the new events for the UI to show. */
  play(move: Move): GameEvent[] {
    const { state, events } = applyMove(this.scenario, this.state, move);
    const changed = JSON.stringify(state) !== JSON.stringify(this.state);
    if (changed) { this.states.push(state); this.moveList.push(move); this.eventLog.push(events); }
    return events;
  }
  /** What the learner can see about the counterpart's mood. Hidden in real mode. */
  visibleMood(): ReturnType<typeof mood> | null { return this.mode === 'real' ? null : mood(this.state); }
  /** How much time is left, 0..1, shown as a bar. Never shows the exact number. */
  timeLeft(): number { return Math.max(0, 1 - this.state.patienceUsed / this.scenario.patienceTotal); }
  moves_available() { return availableMoves(this.scenario, this.state); }
  hint() {
    if (this.mode === 'real') return null;
    const h = coachHint(this.scenario, this.state); if (h) this.hintsUsed += 1; return h;
  }
  /** Go back to before the move with this index (0 = before the first move). Costs nothing in coached mode, counted otherwise. */
  rewindTo(moveIndex: number) {
    if (moveIndex < 0 || moveIndex >= this.moveList.length) return;
    this.states = this.states.slice(0, moveIndex + 1); this.moveList = this.moveList.slice(0, moveIndex); this.eventLog = this.eventLog.slice(0, moveIndex); this.rewinds += 1;
  }
  get finished() { return this.state.phase === 'done'; }
  result(): Result | null { return this.finished ? score(this.scenario, this.state) : null; }
  /** Facts for the learner's notes sheet. */
  notes() {
    const s = this.state, sc = this.scenario;
    return {
      yourLimits: s.limits,
      evidenceYouHold: s.criteriaOwned.map(id => sc.criteria.find(c => c.id === id)!).filter(Boolean),
      whatYouLearned: s.factsLearned.map(id => sc.facts.find(f => f.id === id)!.learnerNote),
      stillUnknown: sc.facts.length - s.factsLearned.length,
      yourAlternative: s.batnaKnown ? sc.batnaText : null,
      theirLatestPosition: s.position,
    };
  }
}

/** Server-side check: replay a stored move list and return the result. Because the engine has no randomness, this is exact. */
export function replay(scenario: Scenario, moves: Move[]): { state: State; result: Result | null } {
  let st = newState(scenario);
  for (const m of moves) st = applyMove(scenario, st, m).state;
  return { state: st, result: st.phase === 'done' ? score(scenario, st) : null };
}
export { thresholds };
