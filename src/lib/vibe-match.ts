// Order matters: a shared link stores each answer as its position (0-3) in these lists.
export const QUESTIONS = {
  eksay: ['daily', 'ironic', 'never', 'observe'],
  friday: ['outside', 'negotiate', 'excuse', 'ignore'],
  loan: ['send_gift', 'terms', 'excuse', 'never_lend'],
  windfall: ['hide', 'treat', 'invest', 'share'],
  sunday: ['solitude', 'deep_talk', 'planning', 'vibes'],
} as const;

export type Answers = Record<string, string>;

export function encodeAnswers(answers: Answers): string {
  const code = Object.entries(QUESTIONS)
    .map(([key, ids]) => (ids as readonly string[]).indexOf(answers[key]))
    .join('');
  return /^[0-3]{5}$/.test(code) ? code : '';
}

/** Number of identical answers (0-5), or null if either side is incomplete. */
export function sharedAnswers(friendCode: string, answers: Answers): number | null {
  const mine = encodeAnswers(answers);
  if (!mine || !/^[0-3]{5}$/.test(friendCode)) return null;
  return [...mine].filter((c, i) => c === friendCode[i]).length;
}

const LOAN: Answers = {
  send_gift: 'You lend with an open hand.',
  terms: 'You lend, and you follow up.',
  excuse: 'You protect your cash quietly.',
  never_lend: 'You keep lending off the table.',
};
const WINDFALL: Answers = {
  hide: 'Surprise money goes to savings.',
  treat: 'Surprise money treats you.',
  invest: 'Surprise money goes to work.',
  share: 'Surprise money gets shared.',
};

export const moneyLines = (a: Answers): [string, string] => [LOAN[a.loan] || '', WINDFALL[a.windfall] || ''];
