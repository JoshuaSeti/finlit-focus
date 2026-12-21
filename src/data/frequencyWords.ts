export interface FrequencyWord {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  traits: string[];
  vibeCategory: 'solitary' | 'disciplined' | 'visionary' | 'empathetic' | 'intuitive' | 'catalyst' | 'resilient' | 'balanced';
}

export const FREQUENCY_WORDS: FrequencyWord[] = [
  // The Quiet Observers & Solitary Thinkers
  {
    id: 'sonder',
    word: 'Sonder',
    phonetic: '/ˈsɒn.dər/',
    partOfSpeech: 'noun',
    definition: 'The profound realization that every stranger passing by is living a life as complex and vivid as your own.',
    traits: ['Deep observer', 'Empathetic listener', 'Understated presence'],
    vibeCategory: 'solitary'
  },
  {
    id: 'solivagant',
    word: 'Solivagant',
    phonetic: '/səˈlɪv.ə.ɡənt/',
    partOfSpeech: 'adjective',
    definition: 'Wandering alone; finding clarity, peace, and momentum only when separated from the noise of the crowd.',
    traits: ['Self-reliant', 'Independent earner', 'Immune to peer pressure'],
    vibeCategory: 'solitary'
  },
  {
    id: 'clinomania',
    word: 'Clinomania',
    phonetic: '/ˌklaɪ.nəˈmeɪ.ni.ə/',
    partOfSpeech: 'noun',
    definition: 'An instinctive craving for sanctuary and stillness away from an overstimulated, demanding world.',
    traits: ['Guards energy', 'Reflective weekends', 'Selective circle'],
    vibeCategory: 'solitary'
  },
  {
    id: 'numinous',
    word: 'Numinous',
    phonetic: '/ˈnjuː.mɪ.nəs/',
    partOfSpeech: 'adjective',
    definition: 'Possessing a quiet sensitivity to the unseen depth, weight, and significance hidden in ordinary moments.',
    traits: ['Philosophical mind', 'Attracted to substance', 'Purpose-driven'],
    vibeCategory: 'solitary'
  },
  {
    id: 'chrysalism',
    word: 'Chrysalism',
    phonetic: '/ˈkrɪs.ə.lɪ.zəm/',
    partOfSpeech: 'noun',
    definition: 'The tranquil comfort of being completely secure indoors while an uncontrollable storm rages outside.',
    traits: ['Defensive planner', 'Emergency fund first', 'Risk conscious'],
    vibeCategory: 'solitary'
  },
  {
    id: 'vellichor',
    word: 'Vellichor',
    phonetic: '/ˈvel.ɪ.kɔː/',
    partOfSpeech: 'noun',
    definition: 'A nostalgic reverence for quiet wisdom, patient foundations, and things built to outlast modern trends.',
    traits: ['Long-term thinker', 'Values old principles', 'Patient compounder'],
    vibeCategory: 'solitary'
  },
  {
    id: 'kenopsia',
    word: 'Kenopsia',
    phonetic: '/kəˈnɒp.si.ə/',
    partOfSpeech: 'noun',
    definition: 'The solemn beauty of spaces usually filled with crowds, observed in complete, lingering quiet.',
    traits: ['Nocturnal creator', 'Thinks at night', 'Focuses in silence'],
    vibeCategory: 'solitary'
  },
  {
    id: 'altschmerz',
    word: 'Altschmerz',
    phonetic: '/ˈɔːlt.ʃmɛərts/',
    partOfSpeech: 'noun',
    definition: 'Weariness with recurring human mistakes, and the quiet determination to break the cycle permanently.',
    traits: ['Cycle breaker', 'First-generation wealth', 'Refuses old traps'],
    vibeCategory: 'solitary'
  },

  // The Disciplined Builders & Anchors
  {
    id: 'ataraxia',
    word: 'Ataraxia',
    phonetic: '/ˌæt.əˈræk.si.ə/',
    partOfSpeech: 'noun',
    definition: 'A state of untroubled, lucid calm that remains completely unshaken even when chaos surrounds you.',
    traits: ['Stoic under stress', 'Zero panic spending', 'Quiet composure'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'sisu',
    word: 'Sisu',
    phonetic: '/ˈsi.suː/',
    partOfSpeech: 'noun',
    definition: 'Extraordinary tenacity and quiet courage displayed when success seems statistically stacked against you.',
    traits: ['Relentless grit', 'Unbreakable focus', 'Zambian hustle engine'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'aequitas',
    word: 'Aequitas',
    phonetic: '/ˈaɪ.kwɪ.tɑːs/',
    partOfSpeech: 'noun',
    definition: 'An incorruptible, instinctive sense of fairness and balance in all dealings, contracts, and promises.',
    traits: ['Straight dealer', 'Honors word', 'Builds trust capital'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'phronesis',
    word: 'Phronesis',
    phonetic: '/frəˈniː.sɪs/',
    partOfSpeech: 'noun',
    definition: 'Practical wisdom forged through real-world trial and error rather than comfortable classroom theory.',
    traits: ['Street smart', 'Fast learner', 'Tactical negotiator'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'meraki',
    word: 'Meraki',
    phonetic: '/məˈrɑː.ki/',
    partOfSpeech: 'verb',
    definition: 'Pouring so much soul, intention, and care into your work that it carries a piece of you forever.',
    traits: ['Craft obsessed', 'Pride in quality', 'High standards'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'anchorage',
    word: 'Anchorage',
    phonetic: '/ˈæŋ.kər.ɪdʒ/',
    partOfSpeech: 'noun',
    definition: 'The rare quality of being the steadfast foundation that others unconsciously lean on in times of instability.',
    traits: ['Family pillar', 'Firm boundaries', 'Dependable leader'],
    vibeCategory: 'disciplined'
  },

  // The Visionaries & Restless Minds
  {
    id: 'sehnsucht',
    word: 'Sehnsucht',
    phonetic: '/ˈzeːn.zʊxt/',
    partOfSpeech: 'noun',
    definition: 'An intense, aching yearning for an elevated state of life that you know you are destined to reach.',
    traits: ['Hungry for growth', 'Nocturnal ambition', 'Refuses ordinary limits'],
    vibeCategory: 'visionary'
  },
  {
    id: 'anemoia',
    word: 'Anemoia',
    phonetic: '/ˌæn.əˈmɔɪ.ə/',
    partOfSpeech: 'noun',
    definition: 'Nostalgia for a golden era or elevated standard of taste that you never personally lived through.',
    traits: ['Vintage soul', 'Timeless aesthetic', 'Appreciates classics'],
    vibeCategory: 'visionary'
  },
  {
    id: 'novaturient',
    word: 'Novaturient',
    phonetic: '/ˌnoʊ.vəˈtʊr.i.ənt/',
    partOfSpeech: 'adjective',
    definition: 'A restless inner surge demanding meaningful reinvention and refusing to remain who you were last year.',
    traits: ['Constant reinvention', 'Fast skill builder', 'Bold risk taker'],
    vibeCategory: 'visionary'
  },
  {
    id: 'kairos',
    word: 'Kairós',
    phonetic: '/kaɪˈrɒs/',
    partOfSpeech: 'noun',
    definition: 'An acute sensitivity to the exact, decisive moment when an opportunity must be seized without hesitation.',
    traits: ['Dealmaker instinct', 'Senses leverage', 'Decisive execution'],
    vibeCategory: 'visionary'
  },
  {
    id: 'elysian',
    word: 'Elysian',
    phonetic: '/ɪˈlɪz.i.ən/',
    partOfSpeech: 'adjective',
    definition: 'Possessing an instinctive attraction to what is divinely inspired, beautiful, and elevated above the mundane.',
    traits: ['High aesthetic eye', 'Curated lifestyle', 'Values elegance'],
    vibeCategory: 'visionary'
  },

  // The Empathetic & Relational Keystones
  {
    id: 'ubuntu',
    word: 'Ubuntu',
    phonetic: '/uːˈbuːn.tuː/',
    partOfSpeech: 'noun',
    definition: 'The certainty that personal elevation is meaningless unless the community rises alongside you.',
    traits: ['Community anchor', 'Multiplies others', 'Builds ecosystems'],
    vibeCategory: 'empathetic'
  },
  {
    id: 'kvell',
    word: 'Kvell',
    phonetic: '/kvɛl/',
    partOfSpeech: 'verb',
    definition: 'Feeling immense, unselfish pride solely because someone in your circle succeeded on their own terms.',
    traits: ['Zero jealousy', 'Pure collaborator', 'Celebrates friends'],
    vibeCategory: 'empathetic'
  },
  {
    id: 'philocalist',
    word: 'Philocalist',
    phonetic: '/fɪˈlɒk.ə.lɪst/',
    partOfSpeech: 'noun',
    definition: 'One who instinctively uncovers warmth, grace, and human dignity in places others overlook.',
    traits: ['Patient listener', 'Warm demeanor', 'Deep loyalty'],
    vibeCategory: 'empathetic'
  },
  {
    id: 'agape',
    word: 'Agape',
    phonetic: '/əˈɡɑː.peɪ/',
    partOfSpeech: 'noun',
    definition: 'Deliberate, unconditional goodwill that acts in the best interest of others without keeping score.',
    traits: ['Silent generosity', 'Genuine integrity', 'Pillar of strength'],
    vibeCategory: 'empathetic'
  },

  // The Perceptive & Intuitive Minds
  {
    id: 'sophrosyne',
    word: 'Sophrosyne',
    phonetic: '/səˈfrɒs.ɪ.ni/',
    partOfSpeech: 'noun',
    definition: 'An enlightened state of healthy self-control, sound judgment, and knowing exactly when enough is enough.',
    traits: ['Flawless impulse control', 'Immune to flex culture', 'Grounded pace'],
    vibeCategory: 'intuitive'
  },
  {
    id: 'perspicacity',
    word: 'Perspicacity',
    phonetic: '/ˌpɜː.spɪˈkæs.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'A sharp, instinctive ability to penetrate false appearances and grasp the underlying truth immediately.',
    traits: ['Human lie detector', 'Spots fake deals', 'Reads between lines'],
    vibeCategory: 'intuitive'
  },
  {
    id: 'sagacity',
    word: 'Sagacity',
    phonetic: '/səˈɡæs.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'The rare combination of deep insight, discernment, and practical wisdom applied to life decisions.',
    traits: ['Trusted advisor', 'Calculates 3 steps ahead', 'Sound counsel'],
    vibeCategory: 'intuitive'
  },
  {
    id: 'lucidity',
    word: 'Lucidity',
    phonetic: '/luːˈsɪd.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'A crystal-clear understanding of one’s own motives, flaws, and strengths without any self-deception.',
    traits: ['Egoless learner', 'High self-awareness', 'Calm clarity'],
    vibeCategory: 'intuitive'
  },

  // The Defiant Catalysts & Free Spirits
  {
    id: 'autarky',
    word: 'Autarky',
    phonetic: '/ˈɔː.tɑː.ki/',
    partOfSpeech: 'noun',
    definition: 'The deliberate, uncompromising pursuit of absolute self-sufficiency and financial independence.',
    traits: ['Hates debt', 'Builds own reserves', 'Independent thinker'],
    vibeCategory: 'catalyst'
  },
  {
    id: 'apoleipis',
    word: 'Apoleipis',
    phonetic: '/ˌæp.əˈlaɪ.pɪs/',
    partOfSpeech: 'noun',
    definition: 'The quiet, unannounced departure from environments, habits, or circles that no longer serve your growth.',
    traits: ['Moves in silence', 'Cuts bad debt', 'Zero drama'],
    vibeCategory: 'catalyst'
  },
  {
    id: 'parrhesia',
    word: 'Parrhesia',
    phonetic: '/pəˈriː.zi.ə/',
    partOfSpeech: 'noun',
    definition: 'The courageous impulse to speak the necessary, uncomfortable truth regardless of social cost.',
    traits: ['Direct communicator', 'Zero flattery', 'Pure honesty'],
    vibeCategory: 'catalyst'
  },

  // The Resilient & Transmuted Souls
  {
    id: 'kintsugi',
    word: 'Kintsugi',
    phonetic: '/kɪnˈtsuː.ɡi/',
    partOfSpeech: 'noun',
    definition: 'The understanding that fractures and scars, once repaired with wisdom, make you far more valuable than before.',
    traits: ['Rebuilt from zero', 'Resilient earner', 'Grounded survivor'],
    vibeCategory: 'resilient'
  },
  {
    id: 'invictus',
    word: 'Invictus',
    phonetic: '/ɪnˈvɪk.təs/',
    partOfSpeech: 'adjective',
    definition: 'An unconquerable inner core that bends under immense real-world pressure but fundamentally refuses to break.',
    traits: ['Tough as nails', 'Provides under stress', 'Never quits'],
    vibeCategory: 'resilient'
  },
  {
    id: 'metanoia',
    word: 'Metanoia',
    phonetic: '/ˌmɛt.əˈnɔɪ.ə/',
    partOfSpeech: 'noun',
    definition: 'A transformative shift in heart and mindset that permanently changes how you navigate reality and money.',
    traits: ['Evolved habits', 'Intentional living', 'Forward focused'],
    vibeCategory: 'resilient'
  },

  // The Harmony & Balance Seekers
  {
    id: 'eudaimonia',
    word: 'Eudaimonia',
    phonetic: '/juː.daɪˈmoʊ.ni.ə/',
    partOfSpeech: 'noun',
    definition: 'A life of deep flourishing, moral purpose, and fulfillment that far surpasses mere transient happiness.',
    traits: ['Holistic wealth', 'Peace of mind', 'Sustainable pace'],
    vibeCategory: 'balanced'
  },
  {
    id: 'lagom',
    word: 'Lagom',
    phonetic: '/ˈlɑː.ɡɔːm/',
    partOfSpeech: 'adverb',
    definition: 'The quiet art of living with not too little, not too much—finding true elegance in balance.',
    traits: ['Minimalist spender', 'Rejects flex culture', 'Clean life'],
    vibeCategory: 'balanced'
  },
  {
    id: 'equanimity',
    word: 'Equanimity',
    phonetic: '/ˌɛk.wəˈnɪm.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'Evenness of mind especially under stress; treating unexpected windfall and unexpected loss with identical poise.',
    traits: ['Steadfast earner', 'Calm investor', 'Unshakable core'],
    vibeCategory: 'balanced'
  }
];

export function determineFrequencyWord(answers: {
  music: string;
  binge: string;
  moneyInstinct: string;
  socialVibe: string;
}): FrequencyWord {
  // Deterministic hash based on choices so matching pairs yield identical frequency words
  const key = `${answers.music}-${answers.binge}-${answers.moneyInstinct}-${answers.socialVibe}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash << 5) - hash + key.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % FREQUENCY_WORDS.length;
  return FREQUENCY_WORDS[index];
}
