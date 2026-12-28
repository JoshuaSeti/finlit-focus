import { EXTRA_QUESTIONS, QUESTIONS } from '@/lib/vibe-match';

const FIRST: Record<string, [string, string[]]> = {
  eksay: ['Do you say “eksay”?', ['🔥 Every day', '😂 Only as a joke', '🙅🏽 Never', '👂🏽 I hear it only']],
  friday: ['Friday plans', ['🏃🏽 On my way', '👀 Who’s there?', '🙏🏽 Polite no', '😴 Reply tomorrow']],
  loan: ['A friend asks for money', ['🎁 It’s a gift', '⏰ Back by Friday', '🙈 “I’m broke”', '🔒 I never lend']],
  windfall: ['Surprise money', ['🐷 Save it', '🍗 Treat myself', '🛠️ Build a skill', '🥤 Treat friends']],
  sunday: ['Your Sunday', ['🌙 Quiet time', '📞 Long call', '🗓️ Plan my week', '🎧 Music and tidying']],
};

export function pickedAnswers(code: string | null) {
  return Object.entries(QUESTIONS).flatMap(([key, ids], n) => {
    const i = code?.[n] && code[n] !== '-' ? Number(code[n]) : -1;
    const extra = EXTRA_QUESTIONS.find((q) => q.key === key);
    const label = i < 0 ? undefined : extra ? extra.options[i]?.[1] : FIRST[key][1][i];
    return label ? [{ key, ask: extra?.ask ?? FIRST[key][0], label }] : [];
  });
}
