// @ts-expect-error Bun provides the test runtime.
import { describe, expect, it } from 'bun:test';
import data from './drills.json';
import { isDrillAnswerCorrect, type Drill } from './drills';

describe('negotiation drill activity scoring', () => {
  const drills = data as Drill[];
  it('grades choice answers using the supplied correct option', () => {
    const item = drills[0].items[0];
    expect(isDrillAnswerCorrect(item, 'b')).toBe(true);
    expect(isDrillAnswerCorrect(item, 'a')).toBe(false);
  });
  it('requires all matching pairs to be correct', () => {
    const item = drills[2].items[0];
    if (item.type !== 'match') throw new Error('Expected matching activity');
    const answer = item.pairs.map((pair) => pair.interest);
    expect(isDrillAnswerCorrect(item, answer)).toBe(true);
    expect(isDrillAnswerCorrect(item, [...answer].reverse())).toBe(false);
    expect(isDrillAnswerCorrect(item, answer.slice(1))).toBe(false);
  });
  it('requires the complete supplied move order', () => {
    const item = drills[4].items[0];
    if (item.type !== 'order') throw new Error('Expected ordering activity');
    expect(isDrillAnswerCorrect(item, item.correctOrder)).toBe(true);
    expect(isDrillAnswerCorrect(item, [...item.correctOrder].reverse())).toBe(false);
    expect(isDrillAnswerCorrect(item, [])).toBe(false);
  });
});