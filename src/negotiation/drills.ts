interface BaseItem {
  id: string;
  prompt: string;
  why: string;
  context?: string;
}

export type DrillItem = BaseItem & (
  | { type: 'choice'; options: { id: string; text: string }[]; correct: string }
  | { type: 'match'; pairs: { position: string; interest: string }[] }
  | { type: 'order'; correctOrder: string[] }
);

export interface Drill {
  id: string;
  title: string;
  principle: string;
  minutes: number;
  passMark: number;
  intro: string;
  items: DrillItem[];
}

/** Each activity earns one point only when its entire answer is correct. */
export function isDrillAnswerCorrect(item: DrillItem, answer: string | string[]): boolean {
  if (item.type === 'choice') return typeof answer === 'string' && answer === item.correct;
  if (!Array.isArray(answer)) return false;
  const expected = item.type === 'match'
    ? item.pairs.map((pair) => pair.interest)
    : item.correctOrder;
  return answer.length === expected.length && expected.every((value, index) => answer[index] === value);
}