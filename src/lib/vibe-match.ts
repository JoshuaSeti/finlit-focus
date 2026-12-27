export const EXTRA_QUESTIONS = [
  { key: 'monthend', icon: '📅', ask: 'Month end. K40 left. What happened?', options: [['bills', '🧾 Bills finished me'], ['vibes', '🍔 Vibes and takeaways'], ['home', '🏡 I sent money home'], ['never', '😌 Mine never gets that low']] },
  { key: 'hustle', icon: '💡', ask: 'Your guy has a “serious business idea”. You?', options: [['numbers', '🧮 Show me the numbers'], ['allin', '🚀 I’m in, let’s go'], ['small', '🤏🏽 I’ll try with a little'], ['no', '🙅🏽 Leave me out']] },
  { key: 'phone', icon: '📱', ask: 'New phone is out. Yours still works.', options: [['keep', '📱 I’m keeping mine'], ['save', '🐷 Save up, then buy'], ['credit', '💳 Get it and pay later'], ['now', '✨ Upgrade today']] },
  { key: 'chilimba', icon: '🤝🏽', ask: 'Chilimba. Is it your thing?', options: [['in', '🤝🏽 I’m already in one'], ['alone', '🔐 I save on my own'], ['invest', '📈 I’d rather invest'], ['gone', '💨 Money doesn’t stay that long']] },
  { key: 'family', icon: '🏡', ask: 'Home calls for help, but you’re tight.', options: [['some', '💛 I send what I can'], ['all', '😮‍💨 I send it and struggle'], ['honest', '🗣️ I say I’m stuck'], ['budget', '📒 I have a family budget']] },
];

// Order matters: a shared link stores each answer as its position (0-3) in these lists.
export const QUESTIONS: Record<string, readonly string[]> = {
  eksay: ['daily', 'ironic', 'never', 'observe'],
  friday: ['outside', 'negotiate', 'excuse', 'ignore'],
  loan: ['send_gift', 'terms', 'excuse', 'never_lend'],
  windfall: ['hide', 'treat', 'invest', 'share'],
  sunday: ['solitude', 'deep_talk', 'planning', 'vibes'],
  ...Object.fromEntries(EXTRA_QUESTIONS.map((q) => [q.key, q.options.map((o) => o[0])])),
};

export type Answers = Record<string, string>;

export function encodeAnswers(answers: Answers): string {
  const code = Object.entries(QUESTIONS).map(([key, ids]) => (ids.includes(answers[key]) ? ids.indexOf(answers[key]) : '-')).join('');
  return /^[0-3]{5}[0-3-]{5}$/.test(code) ? code : '';
}

const decode = (code: string): Answers =>
  Object.fromEntries(Object.entries(QUESTIONS).map(([key, ids], i) => [key, ids[+code[i]]]));

// How each money answer scores, 0-100, in option order.
const SCORES: Record<'save' | 'risk' | 'share', Record<string, number[]>> = {
  save: { windfall: [100, 20, 60, 20], monthend: [50, 0, 60, 100], phone: [100, 80, 20, 0], chilimba: [90, 100, 70, 10] },
  risk: { windfall: [0, 30, 100, 40], hustle: [50, 100, 60, 0], phone: [10, 20, 100, 60], chilimba: [30, 20, 100, 50] },
  share: { loan: [100, 60, 20, 0], windfall: [10, 20, 30, 100], monthend: [30, 40, 100, 20], family: [70, 100, 20, 60] },
};

export function moneyAxes(answers: Answers) {
  const score = (axis: keyof typeof SCORES) => {
    const rows = Object.entries(SCORES[axis]).filter(([q]) => QUESTIONS[q].includes(answers[q]));
    return Math.round(rows.reduce((sum, [q, pts]) => sum + (pts[QUESTIONS[q].indexOf(answers[q])] ?? 50), 0) / (rows.length || 1));
  };
  return { save: score('save'), risk: score('risk'), share: score('share') };
}

/** Money outlook counts for 70%, lifestyle answers for 30%. Null if either side is incomplete. */
export function twinMatch(friendCode: string, answers: Answers) {
  if (!encodeAnswers(answers) || !/^[0-3]{5}[0-3-]{5}$/.test(friendCode)) return null;
  const friend = decode(friendCode);
  const a = moneyAxes(answers), b = moneyAxes(friend);
  const axes = ['save', 'risk', 'share'] as const;
  const money = 1 - axes.reduce((s, k) => s + Math.abs(a[k] - b[k]), 0) / 300;
  const life = ['eksay', 'friday', 'sunday'].filter((k) => answers[k] === friend[k]).length / 3;
  const gap = [...axes].sort((x, y) => Math.abs(a[x] - b[x]) - Math.abs(a[y] - b[y]));
  const words = { save: 'saving', risk: 'risk', share: 'sharing money' };
  return { percent: Math.round(money * 70 + life * 30), why: `Closest on ${words[gap[0]]}. Furthest apart on ${words[gap[2]]}.` };
}

const SUNDAY: Record<string, [string, string]> = {
  solitude: ['🌙', 'quiet'], deep_talk: ['💬', 'deep talks'], planning: ['🗓️', 'planner'], vibes: ['🎧', 'music'],
};

/** The player in four emojis, each with the word it stands for. */
export function emojiPortrait(answers: Answers): [string, string][] {
  const { save, risk, share } = moneyAxes(answers);
  return [
    save >= 60 ? ['🐿️', 'saves first'] : save <= 40 ? ['🛍️', 'enjoys now'] : ['⚖️', 'balanced'],
    risk >= 55 ? ['🚀', 'takes chances'] : ['🛡️', 'plays safe'],
    share >= 55 ? ['🤲🏽', 'open hand'] : ['🔒', 'guards it'],
    SUNDAY[answers.sunday] ?? ['✨', 'own lane'],
  ];
}
