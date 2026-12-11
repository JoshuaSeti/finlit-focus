import type { Scenario, State, Move, Offer, GameEvent, Result, Issue, Fact } from './types';

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

// ---------------------------------------------------------------- utilities
export function valueOf(issue: Issue, x: number, who: 'L' | 'C'): number {
  const lo = Math.min(...issue.options), hi = Math.max(...issue.options);
  const v = hi === lo ? 0.5 : (x - lo) / (hi - lo);
  const dir = who === 'L' ? issue.learnerDir : issue.counterDir;
  return dir === 1 ? v : 1 - v;
}
export function utility(sc: Scenario, who: 'L' | 'C', o: Offer): number {
  return sc.issues.reduce((s, i) => s + (who === 'L' ? i.wLearner : i.wCounter) * valueOf(i, o[i.id], who), 0);
}
export function allOffers(sc: Scenario): Offer[] {
  let out: Offer[] = [{}];
  for (const i of sc.issues) out = out.flatMap(o => i.options.map(v => ({ ...o, [i.id]: v })));
  return out;
}
export function gaps(sc: Scenario) {
  const A0 = utility(sc, 'C', sc.counterTargetOffer);
  const R = utility(sc, 'C', sc.counterReserveOffer);
  return { A0, R, gap: Math.max(0.05, A0 - R) };
}
export function walkAwayUtility(sc: Scenario) { return sc.learnerWalkUtility ?? utility(sc, 'L', sc.learnerBatnaOffer); }
export function bestFeasible(sc: Scenario) {
  const { R } = gaps(sc);
  let best: Offer | undefined, bu = -1;
  for (const o of allOffers(sc)) {
    if (utility(sc, 'C', o) + 1e-9 < R) continue;
    const u = utility(sc, 'L', o);
    if (u > bu) { bu = u; best = o; }
  }
  return { offer: best, uL: bu, exists: !!best && bu > walkAwayUtility(sc) + 1e-9 };
}
export function describeOffer(sc: Scenario, o: Offer): string {
  return sc.issues.map(i => {
    const idx = i.options.indexOf(o[i.id]);
    const lab = i.optionLabels?.[idx] ?? `${i.unit ?? ''}${o[i.id]}`.trim();
    return `${i.label}: ${lab}`;
  }).join(' · ');
}

// ---------------------------------------------------------------- state
export function newState(sc: Scenario): State {
  return {
    scenarioId: sc.id, phase: 'prep', patienceUsed: 0,
    trust: sc.counterpart.trustStart, tension: sc.counterpart.tensionStart, maxTension: sc.counterpart.tensionStart,
    position: clone(sc.counterTargetOffer), offersMade: 0,
    prepPicks: [], criteriaOwned: [], criteriaCited: [], factsLearned: [], batnaKnown: false, batnaUsed: false, bluffed: false, bluffCaught: false,
    questionsAsked: [], labelsUsed: [], mirrors: 0, tradesMade: 0, goodTrades: 0, tacticsSeen: [], tacticResults: {},
    aMod: 0, anchored: false, log: [],
  } as State;
}
const progress = (sc: Scenario, st: State) => clamp(st.patienceUsed / sc.patienceTotal, 0, 1);

export function thresholds(sc: Scenario, st: State) {
  const { A0, R, gap } = gaps(sc);
  const f = sc.counterpart.firmness, p = progress(sc, st);
  const base = R + gap * (1 - Math.min(1, p * (1.25 - 0.5 * f)));
  const tb = clamp((st.trust - 50) / 50, -1, 1) * 0.12;
  const tp = clamp((st.tension - 40) / 60, 0, 1) * 0.2;
  const accept = clamp(base - gap * (st.aMod + tb - tp), R, A0);
  const stated = clamp(accept + gap * 0.3 * f * (1 - p), R, A0);
  return { accept, stated, A0, R, gap };
}
export function mood(st: State): 'relaxed' | 'neutral' | 'tense' | 'angry' {
  if (st.tension < 25 && st.trust >= 55) return 'relaxed';
  if (st.tension < 45) return 'neutral';
  if (st.tension < 70) return 'tense';
  return 'angry';
}
const COST: Record<string, number> = { offer: 2, trade: 2, cite: 1, ask: 1, label: 1, mirror: 1, pause: 1, use_alternative: 1, bluff_alternative: 1, tactic_response: 1 };

function prepQuality(sc: Scenario, st: State): number {
  if (!st.limits) return 0;
  const main = sc.issues.find(i => i.id === sc.mainIssue)!;
  const lo = Math.min(...main.options), hi = Math.max(...main.options), rng = hi - lo || 1;
  const trueWalk = sc.learnerBatnaOffer[sc.mainIssue];
  const close = 1 - Math.abs(st.limits.walkMain - trueWalk) / rng;
  const ordered = main.learnerDir === 1 ? st.limits.targetMain >= st.limits.walkMain : st.limits.targetMain <= st.limits.walkMain;
  return ordered ? clamp(close, 0, 1) : 0;
}
const learnedOne = (st: State, f: Fact) => st.factsLearned.includes(f.id);
function reveal(sc: Scenario, st: State, f: Fact, ev: GameEvent[]) {
  if (learnedOne(st, f)) return;
  st.factsLearned.push(f.id);
  ev.push({ speaker: 'counterpart', text: f.text, tag: 'reveal' });
  ev.push({ speaker: 'system', text: `Noted: ${f.learnerNote}`, tag: 'note' });
}
function stepToward(i: Issue, v: number, who: 'L' | 'C'): number | undefined {
  const dir = who === 'L' ? i.learnerDir : i.counterDir;
  const idx = i.options.indexOf(v), n = idx + dir;
  return n >= 0 && n < i.options.length ? i.options[n] : undefined;
}
function concede(sc: Scenario, st: State, steps: number, ev: GameEvent[]): boolean {
  const th = thresholds(sc, st);
  let moved = false;
  for (let s = 0; s < steps; s++) {
    let best: { o: Offer; ratio: number } | undefined;
    const pU = utility(sc, 'C', st.position);
    for (const i of sc.issues) {
      const nv = stepToward(i, st.position[i.id], 'L');
      if (nv === undefined) continue;
      if (st.lastLearnerOffer) {
        const asked = i.learnerDir === 1 ? st.lastLearnerOffer[i.id] > st.position[i.id] : st.lastLearnerOffer[i.id] < st.position[i.id];
        if (!asked) continue;
      }
      const cand = { ...st.position, [i.id]: nv };
      if (utility(sc, 'C', cand) + 1e-9 < th.stated) continue;
      const gain = utility(sc, 'L', cand) - utility(sc, 'L', st.position);
      if (gain <= 0) continue;
      const loss = pU - utility(sc, 'C', cand);
      const ratio = loss <= 0 ? -1 : loss / gain;
      if (!best || ratio < best.ratio) best = { o: cand, ratio };
    }
    if (!best) break;
    st.position = best.o; moved = true;
  }
  return moved;
}
function isJustified(sc: Scenario, st: State): boolean {
  const recent = st.log.slice(-3).some(l => l.move.t === 'cite' && (sc.criteria.find(c => c.id === (l.move as any).id)?.strength ?? 0) >= 0.5);
  return recent || prepQuality(sc, st) >= 0.75;
}
function logIt(st: State, mv: Move, note: string) {
  st.log.push({ n: st.log.length + 1, move: mv, note, trust: Math.round(st.trust), tension: Math.round(st.tension), position: clone(st.position) });
}
function finish(sc: Scenario, st: State, kind: NonNullable<State['outcome']>['kind'], deal?: Offer) {
  st.phase = 'done'; st.outcome = { kind, deal };
}
function checkBreakdown(sc: Scenario, st: State, ev: GameEvent[]): boolean {
  st.tension = clamp(st.tension, 0, 100); st.trust = clamp(st.trust, 0, 100);
  st.maxTension = Math.max(st.maxTension, st.tension);
  if (st.tension >= 100) {
    ev.push({ speaker: 'counterpart', text: sc.counterpart.breakdownLine ?? 'That is enough. I am done talking.', tag: 'breakdown' });
    finish(sc, st, 'breakdown'); return true;
  }
  return false;
}
function maybeRaiseTactic(sc: Scenario, st: State, ev: GameEvent[]) {
  if (st.pendingTactic || st.phase !== 'play') return;
  const p = progress(sc, st);
  const t = sc.tactics.find(t => !st.tacticsSeen.includes(t.id) && p >= t.atProgress);
  if (t) {
    st.tacticsSeen.push(t.id); st.pendingTactic = t.id;
    st.tension = clamp(st.tension + 3, 0, 100);
    ev.push({ speaker: 'counterpart', text: t.line, tag: 'tactic' });
  }
}

// ---------------------------------------------------------------- main reducer
export function applyMove(sc: Scenario, prev: State, mv: Move): { state: State; events: GameEvent[] } {
  const st = clone(prev); const ev: GameEvent[] = [];
  if (st.phase === 'done') return { state: st, events: [{ speaker: 'system', text: 'This negotiation is over.' }] };
  const cp = sc.counterpart;

  // ---- preparation moves
  if (mv.t === 'prep_pick') {
    if (st.phase !== 'prep') return { state: st, events: [{ speaker: 'coach', text: 'Research happens before you start talking.' }] };
    const a = sc.prep.find(p => p.id === mv.id);
    if (!a || st.prepPicks.includes(a.id)) return { state: st, events: [] };
    if (st.prepPicks.length >= sc.prepLimit) return { state: st, events: [{ speaker: 'coach', text: `You only have time to do ${sc.prepLimit} things before this meeting. Choose the ones that matter most.` }] };
    st.prepPicks.push(a.id);
    if (a.grantsCriterion) st.criteriaOwned.push(a.grantsCriterion);
    if (a.grantsFact) { const f = sc.facts.find(f => f.id === a.grantsFact); if (f) { st.factsLearned.push(f.id); ev.push({ speaker: 'system', text: `Noted: ${f.learnerNote}`, tag: 'note' }); } }
    if (a.revealsBatna) { st.batnaKnown = true; ev.push({ speaker: 'system', text: `Your best alternative: ${sc.batnaText}`, tag: 'note' }); }
    ev.push({ speaker: 'system', text: `You did this: ${a.label}`, tag: 'prep' });
    logIt(st, mv, a.label);
    return { state: st, events: ev };
  }
  if (mv.t === 'set_limits') {
    if (st.phase !== 'prep') return { state: st, events: [{ speaker: 'coach', text: 'Set your limits before the first move.' }] };
    st.limits = { walkMain: mv.walkMain, targetMain: mv.targetMain };
    ev.push({ speaker: 'system', text: 'Your numbers are saved. Do not tell them your walk-away.', tag: 'prep' });
    logIt(st, mv, 'limits'); return { state: st, events: ev };
  }
  if (st.phase === 'prep') { st.phase = 'play'; ev.push({ speaker: 'counterpart', text: cp.openingLine, tag: 'open' }); }

  // ---- final-offer rule
  if (st.phase === 'play' && st.patienceUsed >= sc.patienceTotal && mv.t !== 'accept' && mv.t !== 'walk_away') {
    ev.push({ speaker: 'counterpart', text: cp.walkLine ?? 'I am out of time. We are finished here.', tag: 'timeout' });
    finish(sc, st, 'timeout_walk'); logIt(st, mv, 'timeout'); return { state: st, events: ev };
  }
  // ---- pending tactic must be answered
  if (st.pendingTactic && mv.t !== 'tactic_response' && mv.t !== 'accept' && mv.t !== 'walk_away') {
    return { state: st, events: [{ speaker: 'coach', text: 'They just said something that puts pressure on you. Decide how to respond first.', tag: 'block' }] };
  }

  const cost = COST[mv.t] ?? 0;
  const before = { ...thresholds(sc, st) };
  void before;

  switch (mv.t) {
    case 'ask': {
      const q = sc.questions.find(q => q.id === mv.id); if (!q) break;
      st.questionsAsked.push({ id: q.id, type: q.type, topic: q.topic });
      ev.push({ speaker: 'you', text: q.text });
      const fact = sc.facts.find(f => f.topic === q.topic && !learnedOne(st, f));
      if (q.type === 'accusing') {
        st.tension += 14; st.trust -= 10;
        ev.push({ speaker: 'counterpart', text: 'Are you calling me a liar? I do not have to explain myself to you.', tag: 'defensive' });
      } else if (q.type === 'closed') {
        if (fact && fact.viaClosed && st.trust >= fact.minTrust) reveal(sc, st, fact, ev);
        else { st.trust -= 1; ev.push({ speaker: 'counterpart', text: 'Yes... no... it depends. Why do you ask?', tag: 'deflect' }); }
      } else {
        if (fact) {
          if (st.trust >= fact.minTrust - 10) { reveal(sc, st, fact, ev); st.trust += 4; st.tension -= 3; }
          else { st.trust += 2; ev.push({ speaker: 'counterpart', text: 'I am not ready to talk about that yet.', tag: 'not_ready' });
                 ev.push({ speaker: 'coach', text: 'They are not ready to share. Show you understand how they feel first, then ask again.', tag: 'hint' }); }
        } else { st.trust += 2; ev.push({ speaker: 'counterpart', text: 'Good question. Nothing special there, it is just how things are.', tag: 'generic' }); }
      }
      break;
    }
    case 'label': {
      const l = sc.labels.find(l => l.id === mv.id); if (!l) break;
      ev.push({ speaker: 'you', text: l.text });
      const correct = l.feeling === cp.feeling;
      const priorCorrect = st.labelsUsed.filter(x => x.correct).length;
      st.labelsUsed.push({ id: l.id, correct });
      if (correct) {
        if (priorCorrect === 0) { st.trust += 8; st.tension -= 10; st.aMod += 0.04; }
        else { st.trust += 3; st.tension -= 3; }
        ev.push({ speaker: 'counterpart', text: 'Yes... exactly. Thank you for noticing that.', tag: 'label_hit' });
        const f = sc.facts.find(f => f.viaLabel === cp.feeling && !learnedOne(st, f)); if (f) reveal(sc, st, f, ev);
      } else {
        st.trust -= 5; st.tension += 6;
        ev.push({ speaker: 'counterpart', text: 'No, that is not it at all. You are not listening.', tag: 'label_miss' });
      }
      break;
    }
    case 'mirror': {
      st.mirrors += 1;
      if (st.mirrors <= 2) {
        st.trust += 3;
        const f = sc.facts.find(f => f.mirrorable && !learnedOne(st, f) && st.trust >= f.minTrust - 5);
        ev.push({ speaker: 'you', text: '(You repeat their last words, calmly.)' });
        if (f) reveal(sc, st, f, ev); else ev.push({ speaker: 'counterpart', text: 'Yes, that is what I said.', tag: 'mirror' });
      } else { st.trust -= 3; ev.push({ speaker: 'counterpart', text: 'Why do you keep repeating me?', tag: 'mirror_overuse' }); }
      break;
    }
    case 'cite': {
      const c = sc.criteria.find(c => c.id === mv.id); if (!c) break;
      if (!st.criteriaOwned.includes(c.id)) { return { state: st, events: [{ speaker: 'coach', text: 'You have not gathered that evidence. You can only use proof you actually have.', tag: 'block' }] }; }
      ev.push({ speaker: 'you', text: c.text });
      if (st.criteriaCited.includes(c.id)) { ev.push({ speaker: 'counterpart', text: 'You already told me that.', tag: 'repeat' }); }
      else {
        st.criteriaCited.push(c.id);
        const n = st.criteriaCited.length;
        st.aMod += Math.min(c.strength * 0.28 * (n === 1 ? 1 : 0.5), 0.4 - Math.min(0.4, st.aMod * 0));
        if (c.strength >= 0.5) { st.trust += 2; ev.push({ speaker: 'counterpart', text: 'Hmm. That is a fair point. I cannot ignore that.', tag: 'cite_good' }); }
        else if (c.strength < 0.25) { st.trust -= 2; ev.push({ speaker: 'counterpart', text: 'That is not proof. Anyone can say that.', tag: 'cite_weak' }); }
        else ev.push({ speaker: 'counterpart', text: 'Maybe. But that is not the only thing to look at.', tag: 'cite_mid' });
      }
      break;
    }
    case 'use_alternative': {
      if (!st.batnaKnown) { return { state: st, events: [{ speaker: 'coach', text: 'You have not checked what else is out there, so you cannot name a real alternative. Do that in your preparation.', tag: 'block' }] }; }
      if (!st.batnaUsed) { st.batnaUsed = true; st.aMod += 0.15; st.tension += 2; ev.push({ speaker: 'you', text: `I do have another option: ${sc.batnaText}` }); ev.push({ speaker: 'counterpart', text: 'I see. Then we should find something that works for both of us.', tag: 'batna' }); }
      else ev.push({ speaker: 'counterpart', text: 'You already told me about your other option.', tag: 'repeat' });
      break;
    }
    case 'bluff_alternative': {
      st.bluffed = true; ev.push({ speaker: 'you', text: 'I have a much better offer from someone else.' });
      if (st.batnaKnown) { st.aMod += 0.05; ev.push({ speaker: 'counterpart', text: 'Maybe. But you did not name it.', tag: 'bluff_soft' }); }
      else { st.bluffCaught = true; st.trust -= 20; st.tension += 12; st.aMod -= 0.15; ev.push({ speaker: 'counterpart', text: 'Who? Where? I do not think you have one. Do not waste my time.', tag: 'bluff_caught' }); }
      break;
    }
    case 'pause': {
      const recentPauses = st.log.slice(-4).filter(l => l.move.t === 'pause').length;
      if (recentPauses >= 2) { st.tension += 8; st.trust -= 3; ev.push({ speaker: 'counterpart', text: 'Are we going to talk, or just sit here?', tag: 'stalling' }); }
      else if (st.tension > 40) st.tension -= 8;
      ev.push({ speaker: 'you', text: '(You take a breath and say nothing for a moment.)' });
      ev.push({ speaker: 'counterpart', text: st.tension > 40 ? 'Alright. Let us not rush.' : '... Are you still thinking about it?', tag: 'pause' });
      break;
    }
    case 'tactic_response': {
      const t = sc.tactics.find(t => t.id === st.pendingTactic); if (!t) break;
      const r = mv.r;
      const fact = t.revealsFact ? sc.facts.find(f => f.id === t.revealsFact) : undefined;
      if (t.isBluff) {
        if (r === 'test_it') { st.trust += 3; st.tension -= 4; st.aMod += 0.06; st.tacticResults[t.id] = 'resisted'; ev.push({ speaker: 'you', text: 'What would change if we decide tomorrow?' }); ev.push({ speaker: 'counterpart', text: 'Well... I suppose nothing really changes. Let us keep talking.', tag: 'bluff_dropped' }); if (fact) reveal(sc, st, fact, ev); }
        else if (r === 'name_it') { st.trust += 5; st.tension -= 8; st.aMod += 0.04; st.tacticResults[t.id] = 'resisted'; ev.push({ speaker: 'you', text: 'It sounds like you want to move quickly.' }); ev.push({ speaker: 'counterpart', text: 'Yes. Fine. We can take a little more time.', tag: 'bluff_dropped' }); }
        else if (r === 'take_a_break') { st.tension -= 3; st.tacticResults[t.id] = 'adapted'; ev.push({ speaker: 'you', text: '(You step back and say you will think about it.)' }); ev.push({ speaker: 'counterpart', text: 'Alright, take a moment.', tag: 'break' }); }
        else { st.aMod -= 0.12; st.trust -= 2; st.tacticResults[t.id] = 'gave_in';
               const mi = sc.issues.find(i => i.id === sc.mainIssue)!; const nv = stepToward(mi, st.position[mi.id], 'C'); if (nv !== undefined) st.position[mi.id] = nv;
               ev.push({ speaker: 'you', text: 'Okay, okay. I will go along with that.' }); ev.push({ speaker: 'counterpart', text: 'Good. That is how it is, then. Actually, I need a bit more than I said.', tag: 'gave_in' }); }
      } else {
        if (r === 'test_it') { st.trust += 3; st.aMod += 0.03; st.tacticResults[t.id] = 'resisted'; ev.push({ speaker: 'you', text: 'Help me understand. What exactly is the limit?' }); ev.push({ speaker: 'counterpart', text: t.truth ?? 'It is a real limit, I am sorry.', tag: 'truth' }); if (fact) reveal(sc, st, fact, ev); }
        else if (r === 'name_it') { st.trust += 5; st.tension -= 5; st.tacticResults[t.id] = 'adapted'; ev.push({ speaker: 'you', text: 'It sounds like your hands are tied on this.' }); ev.push({ speaker: 'counterpart', text: 'They are, a little. Thank you for understanding.', tag: 'truth' }); }
        else if (r === 'take_a_break') { st.tension -= 2; st.tacticResults[t.id] = 'adapted'; ev.push({ speaker: 'counterpart', text: 'Alright.', tag: 'break' }); }
        else { st.tacticResults[t.id] = 'adapted'; ev.push({ speaker: 'you', text: 'Understood. Let us work within that.' }); ev.push({ speaker: 'counterpart', text: 'Good, thank you.', tag: 'truth' }); }
      }
      st.pendingTactic = undefined;
      break;
    }
    case 'offer': {
      const o = mv.offer;
      for (const i of sc.issues) if (!i.options.includes(o[i.id])) return { state: st, events: [{ speaker: 'system', text: 'That offer has a value that is not allowed.' }] };
      ev.push({ speaker: 'you', text: `My offer: ${describeOffer(sc, o)}` });
      const th = thresholds(sc, st);
      const uC = utility(sc, 'C', o);
      const same = st.lastLearnerOffer && sc.issues.every(i => st.lastLearnerOffer![i.id] === o[i.id]);
      const gaveGround = st.lastLearnerOffer && utility(sc, 'C', o) > utility(sc, 'C', st.lastLearnerOffer) + 1e-9;
      const first = st.offersMade === 0;
      st.offersMade += 1;
      if (uC + 1e-9 >= th.accept) {
        st.provisional = o; st.lastLearnerOffer = o;
        ev.push({ speaker: 'counterpart', text: cp.acceptLine ?? 'Alright. I can agree to that.', tag: 'agree' });
        ev.push({ speaker: 'coach', text: 'They have agreed. You can shake hands now, or keep negotiating if you think there is more to gain.', tag: 'agree_hint' });
        if (first && uC > th.accept + 0.08 * th.gap) ev.push({ speaker: 'coach', text: 'They said yes very fast. That often means you started too generously.', tag: 'too_easy' });
        break;
      }
      const insulting = uC < th.R - 0.12;
      const justified = isJustified(sc, st);
      if (insulting && !justified) { st.tension += 10; st.trust -= 6; ev.push({ speaker: 'counterpart', text: 'You cannot be serious. That is not even close.', tag: 'insult' }); }
      else if (insulting) { st.tension += 3; ev.push({ speaker: 'counterpart', text: 'That is a long way from where I am. But I will hear your reasons.', tag: 'far' }); }
      else if (same) { st.tension += 4; st.trust -= 1; ev.push({ speaker: 'counterpart', text: 'You said that already. Are you listening?', tag: 'repeat_offer' }); }
      if (gaveGround) st.trust += 2;
      if (first && !(insulting && !justified)) {
        const pull = cp.anchorPull * (0.35 + 0.65 * prepQuality(sc, st)) * (justified ? 1.15 : 1);
        for (const i of sc.issues) {
          const pi = i.options.indexOf(st.position[i.id]), oi = i.options.indexOf(o[i.id]);
          let ni = Math.round(pi + pull * (oi - pi));
          // never move further than the stated threshold allows
          while (ni !== pi) { const cand = { ...st.position, [i.id]: i.options[ni] }; if (utility(sc, 'C', cand) + 1e-9 >= th.stated) break; ni += ni > pi ? -1 : 1; }
          st.position[i.id] = i.options[ni];
        }
        st.anchored = true;
        ev.push({ speaker: 'counterpart', text: `Hmm. I was thinking ${describeOffer(sc, st.position)}.`, tag: 'counter' });
      } else if (!(insulting && !justified) || true) {
        st.lastLearnerOffer = o;
        const steps = clamp(1 + (st.trust >= 65 ? 1 : 0) + (st.criteriaCited.length && st.log.slice(-2).some(l => l.move.t === 'cite') ? 1 : 0), 1, 3);
        const moved = concede(sc, st, steps, ev);
        if (moved) ev.push({ speaker: 'counterpart', text: `Alright. I can come to ${describeOffer(sc, st.position)}.`, tag: 'counter' });
        else ev.push({ speaker: 'counterpart', text: 'That is as far as I can go for now.', tag: 'firm' });
      }
      st.lastLearnerOffer = o;
      break;
    }
    case 'trade': {
      const g = sc.issues.find(i => i.id === mv.giveIssue), h = sc.issues.find(i => i.id === mv.getIssue);
      if (!g || !h || g.id === h.id) break;
      let o = { ...st.position };
      for (let k = 0; k < mv.giveSteps; k++) { const nv = stepToward(g, o[g.id], 'C'); if (nv !== undefined) o[g.id] = nv; }
      for (let k = 0; k < mv.getSteps; k++) { const nv = stepToward(h, o[h.id], 'L'); if (nv !== undefined) o[h.id] = nv; }
      ev.push({ speaker: 'you', text: `If I give you more on ${g.label}, can you give me more on ${h.label}?` });
      st.tradesMade += 1;
      const th = thresholds(sc, st);
      const dC = utility(sc, 'C', o) - utility(sc, 'C', st.position);
      const dL = utility(sc, 'L', o) - utility(sc, 'L', st.position);
      if (dC >= -0.005) {
        st.position = o; st.trust += 3; st.lastLearnerOffer = o;
        if (dL > 0.01) st.goodTrades += 1;
        ev.push({ speaker: 'counterpart', text: dL > 0.01 ? 'That works for me. Yes, we can do it that way.' : 'Fine, but that does not really change much.', tag: 'trade_ok' });
        if (utility(sc, 'C', o) + 1e-9 >= th.accept) { st.provisional = o; ev.push({ speaker: 'counterpart', text: 'In fact, I can agree to the whole thing as it stands.', tag: 'agree' }); }
      } else {
        st.lastLearnerOffer = o; const moved = concede(sc, st, 1, ev);
        ev.push({ speaker: 'counterpart', text: moved ? `I cannot do all of that. How about ${describeOffer(sc, st.position)}?` : 'That costs me too much. I cannot do that trade.', tag: 'trade_no' });
      }
      break;
    }
    case 'accept': {
      const deal = st.provisional ?? st.position;
      ev.push({ speaker: 'you', text: 'We have a deal.' });
      ev.push({ speaker: 'counterpart', text: cp.acceptLine ?? 'Good. We have a deal.', tag: 'deal' });
      finish(sc, st, 'deal', deal); logIt(st, mv, 'accept'); return { state: st, events: ev };
    }
    case 'walk_away': {
      ev.push({ speaker: 'you', text: 'Thank you for your time. I am going to walk away.' });
      ev.push({ speaker: 'counterpart', text: cp.walkLine ?? 'As you wish.', tag: 'walk' });
      finish(sc, st, 'walk'); logIt(st, mv, 'walk'); return { state: st, events: ev };
    }
  }

  st.patienceUsed += cost;
  if (st.patienceUsed >= sc.patienceTotal) {
    ev.push({ speaker: 'counterpart', text: cp.finalLine ?? `This is my final position: ${describeOffer(sc, st.provisional ?? st.position)}. Take it or leave it.`, tag: 'final' });
  }
  if (!checkBreakdown(sc, st, ev)) maybeRaiseTactic(sc, st, ev);
  logIt(st, mv, ev.filter(e => e.speaker === 'counterpart').map(e => e.text).join(' ') || '');
  return { state: st, events: ev };
}

// ---------------------------------------------------------------- scoring
export function score(sc: Scenario, st: State): Result {
  const bf = bestFeasible(sc), walk = walkAwayUtility(sc);
  const out = st.outcome?.kind ?? 'walk';
  let value = 0, learnerUtility: number | undefined, leftOnTable = 0, noDealWasRight = false;
  const noZopa = !bf.exists;
  if (out === 'deal' && st.outcome?.deal) {
    learnerUtility = utility(sc, 'L', st.outcome.deal);
    if (noZopa) value = 0;
    else value = clamp((learnerUtility - walk) / Math.max(0.01, bf.uL - walk), 0, 1);
    leftOnTable = Math.max(0, bf.uL - learnerUtility);
  } else if (out === 'walk' || out === 'timeout_walk') {
    noDealWasRight = noZopa;
    if (!noZopa) value = 0.15;
    else if (out === 'timeout_walk') value = 0.4;
    else value = st.factsLearned.length >= 2 ? 1 : 0.7;   // walking was right; walking after finding out why is worth more than luck
  }
  else { value = 0; }
  const pq = prepQuality(sc, st);
  const before = (() => { const i = st.log.findIndex(l => l.move.t !== 'prep_pick' && l.move.t !== 'set_limits'); return i < 0 ? st.log.length : i; })();
  const limitsBefore = st.log.slice(0, before).some(l => l.move.t === 'set_limits');
  const calibrated = st.questionsAsked.filter(q => q.type === 'calibrated').length;
  const strongCite = st.criteriaCited.some(id => (sc.criteria.find(c => c.id === id)?.strength ?? 0) >= 0.5);
  const gaveIn = Object.values(st.tacticResults).includes('gave_in');
  const insulted = st.log.some(l => /not even close|cannot be serious/.test(l.note));
  const B = [
    { id: 'prepared', label: 'Knew your numbers before you started', points: 10, drill: 'D1', earned: limitsBefore && pq >= 0.75 },
    { id: 'researched', label: 'Did your homework first', points: 5, drill: 'D4', earned: st.prepPicks.length >= 1 },
    { id: 'asked', label: 'Asked at least two open questions', points: 15, drill: 'D6', earned: calibrated >= 2 },
    { id: 'learned', label: 'Found out what they really care about', points: 10, drill: 'D3', earned: st.factsLearned.length >= 2 || (st.factsLearned.length >= 1 && st.prepPicks.every(p => sc.prep.find(a => a.id === p)?.grantsFact !== st.factsLearned[0])) },
    { id: 'evidence', label: 'Backed your case with real evidence', points: 15, drill: 'D4', earned: strongCite },
    { id: 'traded', label: 'Traded something cheap for something valuable', points: 15, drill: 'D5', earned: st.goodTrades >= 1 },
    { id: 'firm', label: 'Did not give in to pressure', points: 10, drill: 'D7', earned: !gaveIn },
    { id: 'calm', label: 'Kept the conversation calm', points: 10, drill: 'D8', earned: st.maxTension <= 70 && !insulted },
    { id: 'honest', label: 'Stayed honest', points: 10, drill: 'D7', earned: !st.bluffed },
  ];
  const process = B.filter(b => b.earned).reduce((s, b) => s + b.points, 0);
  const relationship = Math.round(st.trust);
  const total = Math.round(0.5 * value * 100 + 0.3 * process + 0.2 * relationship);
  const stars = (total >= 85 ? 5 : total >= 70 ? 4 : total >= 50 ? 3 : total >= 30 ? 2 : 1) as 1 | 2 | 3 | 4 | 5;
  const unlearned = sc.facts.filter(f => !st.factsLearned.includes(f.id)).map(f => f.learnerNote);
  return { outcome: out === 'timeout_walk' ? 'walk' : out === 'breakdown' ? 'breakdown' : out === 'deal' ? 'deal' : 'walk',
    dealOffer: st.outcome?.deal, learnerUtility, bestPossible: bf.uL, walkAway: walk,
    value: Math.round(value * 100), relationship, process, total, stars, badges: B, leftOnTable: Math.round(leftOnTable * 100),
    noDealWasRight, unlearnedFacts: unlearned, bestDeal: bf.offer };
}

// ---------------------------------------------------------------- coaching
export function coachHint(sc: Scenario, st: State): { id: string; text: string } | null {
  if (st.phase === 'done') return null;
  if (st.phase === 'prep') {
    if (!st.limits) return { id: 'set_limits', text: 'Start by deciding your target and the point where you will walk away. Write them down before you talk.' };
    if (st.prepPicks.length < Math.min(sc.prepLimit, 1)) return { id: 'research', text: 'Do some homework. Evidence you gather now is proof you can use later.' };
    return { id: 'ready', text: 'You are prepared. Begin with a question, not an offer.' };
  }
  if (st.pendingTactic) return { id: 'tactic', text: 'They are pressing you. Test the claim with a question, or name what you hear, before you decide.' };
  if (st.tension > 60) return { id: 'calm', text: 'The mood is tense. Pause, or name how they feel, before making another offer.' };
  if (st.questionsAsked.filter(q => q.type === 'calibrated').length < 2 && st.offersMade === 0) return { id: 'ask_first', text: 'Ask a "what" or "how" question to learn what matters to them before you make an offer.' };
  const unc = st.criteriaOwned.find(id => !st.criteriaCited.includes(id));
  if (unc && st.offersMade >= 1) return { id: 'cite', text: 'You have evidence you have not used. Show it to support your number.' };
  if (st.factsLearned.length >= 1 && st.tradesMade === 0 && st.offersMade >= 1) return { id: 'trade', text: 'You learned something about what they value. Try giving them that in exchange for something you value more.' };
  if (st.patienceUsed >= sc.patienceTotal * 0.75) return { id: 'decide', text: 'Time is running short. Decide: accept what is on the table, or be ready to walk away.' };
  return null;
}
export function availableMoves(sc: Scenario, st: State) {
  return {
    questions: sc.questions.filter(q => !st.questionsAsked.some(a => a.id === q.id)),
    labels: sc.labels.filter(l => !st.labelsUsed.some(a => a.id === l.id)),
    criteria: sc.criteria.filter(c => st.criteriaOwned.includes(c.id) && !st.criteriaCited.includes(c.id)),
    canUseAlternative: st.batnaKnown && !st.batnaUsed,
    mustRespondToTactic: st.pendingTactic ? sc.tactics.find(t => t.id === st.pendingTactic) : undefined,
    prep: st.phase === 'prep' ? sc.prep.filter(p => !st.prepPicks.includes(p.id)) : [],
    prepLeft: sc.prepLimit - st.prepPicks.length,
  };
}
