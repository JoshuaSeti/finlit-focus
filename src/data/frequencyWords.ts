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
    definition: 'You remember that everyone has a full life of their own.',
    traits: ['Deep observer', 'Empathetic listener', 'Understated presence'],
    vibeCategory: 'solitary'
  },
  {
    id: 'solivagant',
    word: 'Solivagant',
    phonetic: '/səˈlɪv.ə.ɡənt/',
    partOfSpeech: 'adjective',
    definition: 'You think best when you go your own way.',
    traits: ['Self-reliant', 'Independent earner', 'Immune to peer pressure'],
    vibeCategory: 'solitary'
  },
  {
    id: 'clinomania',
    word: 'Clinomania',
    phonetic: '/ˌklaɪ.nəˈmeɪ.ni.ə/',
    partOfSpeech: 'noun',
    definition: 'You love rest and quiet time.',
    traits: ['Guards energy', 'Reflective weekends', 'Selective circle'],
    vibeCategory: 'solitary'
  },
  {
    id: 'numinous',
    word: 'Numinous',
    phonetic: '/ˈnjuː.mɪ.nəs/',
    partOfSpeech: 'adjective',
    definition: 'You notice deep meaning in small moments.',
    traits: ['Philosophical mind', 'Attracted to substance', 'Purpose-driven'],
    vibeCategory: 'solitary'
  },
  {
    id: 'chrysalism',
    word: 'Chrysalism',
    phonetic: '/ˈkrɪs.ə.lɪ.zəm/',
    partOfSpeech: 'noun',
    definition: 'You feel calm indoors while the world is noisy.',
    traits: ['Defensive planner', 'Emergency fund first', 'Risk conscious'],
    vibeCategory: 'solitary'
  },
  {
    id: 'vellichor',
    word: 'Vellichor',
    phonetic: '/ˈvel.ɪ.kɔː/',
    partOfSpeech: 'noun',
    definition: 'You love old things and the stories in them.',
    traits: ['Long-term thinker', 'Values old principles', 'Patient compounder'],
    vibeCategory: 'solitary'
  },
  {
    id: 'kenopsia',
    word: 'Kenopsia',
    phonetic: '/kəˈnɒp.si.ə/',
    partOfSpeech: 'noun',
    definition: 'You notice the quiet in places that are usually busy.',
    traits: ['Nocturnal creator', 'Thinks at night', 'Focuses in silence'],
    vibeCategory: 'solitary'
  },
  {
    id: 'altschmerz',
    word: 'Altschmerz',
    phonetic: '/ˈɔːlt.ʃmɛərts/',
    partOfSpeech: 'noun',
    definition: 'You keep facing the same old problems, and keep thinking.',
    traits: ['Cycle breaker', 'First-generation wealth', 'Refuses old traps'],
    vibeCategory: 'solitary'
  },

  // The Disciplined Builders & Anchors
  {
    id: 'ataraxia',
    word: 'Ataraxia',
    phonetic: '/ˌæt.əˈræk.si.ə/',
    partOfSpeech: 'noun',
    definition: 'You stay calm when others panic.',
    traits: ['Stoic under stress', 'Zero panic spending', 'Quiet composure'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'sisu',
    word: 'Sisu',
    phonetic: '/ˈsi.suː/',
    partOfSpeech: 'noun',
    definition: 'You keep going when it gets hard.',
    traits: ['Relentless grit', 'Unbreakable focus', 'Zambian hustle engine'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'aequitas',
    word: 'Aequitas',
    phonetic: '/ˈaɪ.kwɪ.tɑːs/',
    partOfSpeech: 'noun',
    definition: 'You care about being fair.',
    traits: ['Straight dealer', 'Honors word', 'Builds trust capital'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'phronesis',
    word: 'Phronesis',
    phonetic: '/frəˈniː.sɪs/',
    partOfSpeech: 'noun',
    definition: 'You make wise, practical choices.',
    traits: ['Street smart', 'Fast learner', 'Tactical negotiator'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'meraki',
    word: 'Meraki',
    phonetic: '/məˈrɑː.ki/',
    partOfSpeech: 'verb',
    definition: 'You put your heart into what you do.',
    traits: ['Craft obsessed', 'Pride in quality', 'High standards'],
    vibeCategory: 'disciplined'
  },
  {
    id: 'anchorage',
    word: 'Anchorage',
    phonetic: '/ˈæŋ.kər.ɪdʒ/',
    partOfSpeech: 'noun',
    definition: 'You are the steady one people lean on.',
    traits: ['Family pillar', 'Firm boundaries', 'Dependable leader'],
    vibeCategory: 'disciplined'
  },

  // The Visionaries & Restless Minds
  {
    id: 'sehnsucht',
    word: 'Sehnsucht',
    phonetic: '/ˈzeːn.zʊxt/',
    partOfSpeech: 'noun',
    definition: 'You long for something bigger.',
    traits: ['Hungry for growth', 'Nocturnal ambition', 'Refuses ordinary limits'],
    vibeCategory: 'visionary'
  },
  {
    id: 'anemoia',
    word: 'Anemoia',
    phonetic: '/ˌæn.əˈmɔɪ.ə/',
    partOfSpeech: 'noun',
    definition: 'You miss times you never lived in.',
    traits: ['Vintage soul', 'Timeless aesthetic', 'Appreciates classics'],
    vibeCategory: 'visionary'
  },
  {
    id: 'novaturient',
    word: 'Novaturient',
    phonetic: '/ˌnoʊ.vəˈtʊr.i.ənt/',
    partOfSpeech: 'adjective',
    definition: 'You want change and you act on it.',
    traits: ['Constant reinvention', 'Fast skill builder', 'Bold risk taker'],
    vibeCategory: 'visionary'
  },
  {
    id: 'kairos',
    word: 'Kairós',
    phonetic: '/kaɪˈrɒs/',
    partOfSpeech: 'noun',
    definition: 'You know the right moment to move.',
    traits: ['Dealmaker instinct', 'Senses leverage', 'Decisive execution'],
    vibeCategory: 'visionary'
  },
  {
    id: 'elysian',
    word: 'Elysian',
    phonetic: '/ɪˈlɪz.i.ən/',
    partOfSpeech: 'adjective',
    definition: 'You bring a sense of peace and joy.',
    traits: ['High aesthetic eye', 'Curated lifestyle', 'Values elegance'],
    vibeCategory: 'visionary'
  },

  // The Empathetic & Relational Keystones
  {
    id: 'ubuntu',
    word: 'Ubuntu',
    phonetic: '/uːˈbuːn.tuː/',
    partOfSpeech: 'noun',
    definition: 'You believe we do well when others do well.',
    traits: ['Community anchor', 'Multiplies others', 'Builds ecosystems'],
    vibeCategory: 'empathetic'
  },
  {
    id: 'kvell',
    word: 'Kvell',
    phonetic: '/kvɛl/',
    partOfSpeech: 'verb',
    definition: 'You feel proud when your people win.',
    traits: ['Zero jealousy', 'Pure collaborator', 'Celebrates friends'],
    vibeCategory: 'empathetic'
  },
  {
    id: 'philocalist',
    word: 'Philocalist',
    phonetic: '/fɪˈlɒk.ə.lɪst/',
    partOfSpeech: 'noun',
    definition: 'You see beauty in everyday things.',
    traits: ['Patient listener', 'Warm demeanor', 'Deep loyalty'],
    vibeCategory: 'empathetic'
  },
  {
    id: 'agape',
    word: 'Agape',
    phonetic: '/əˈɡɑː.peɪ/',
    partOfSpeech: 'noun',
    definition: 'You give without expecting anything back.',
    traits: ['Silent generosity', 'Genuine integrity', 'Pillar of strength'],
    vibeCategory: 'empathetic'
  },

  // The Perceptive & Intuitive Minds
  {
    id: 'sophrosyne',
    word: 'Sophrosyne',
    phonetic: '/səˈfrɒs.ɪ.ni/',
    partOfSpeech: 'noun',
    definition: 'You have self-control and balance.',
    traits: ['Flawless impulse control', 'Immune to flex culture', 'Grounded pace'],
    vibeCategory: 'intuitive'
  },
  {
    id: 'perspicacity',
    word: 'Perspicacity',
    phonetic: '/ˌpɜː.spɪˈkæs.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'You see what others miss.',
    traits: ['Human lie detector', 'Spots fake deals', 'Reads between lines'],
    vibeCategory: 'intuitive'
  },
  {
    id: 'sagacity',
    word: 'Sagacity',
    phonetic: '/səˈɡæs.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'People trust your advice.',
    traits: ['Trusted advisor', 'Calculates 3 steps ahead', 'Sound counsel'],
    vibeCategory: 'intuitive'
  },
  {
    id: 'lucidity',
    word: 'Lucidity',
    phonetic: '/luːˈsɪd.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'You know yourself clearly.',
    traits: ['Egoless learner', 'High self-awareness', 'Calm clarity'],
    vibeCategory: 'intuitive'
  },

  // The Defiant Catalysts & Free Spirits
  {
    id: 'autarky',
    word: 'Autarky',
    phonetic: '/ˈɔː.tɑː.ki/',
    partOfSpeech: 'noun',
    definition: 'You like to stand on your own.',
    traits: ['Hates debt', 'Builds own reserves', 'Independent thinker'],
    vibeCategory: 'catalyst'
  },
  {
    id: 'apoleipis',
    word: 'Apoleipis',
    phonetic: '/ˌæp.əˈlaɪ.pɪs/',
    partOfSpeech: 'noun',
    definition: 'You quietly leave what is bad for you.',
    traits: ['Moves in silence', 'Cuts bad debt', 'Zero drama'],
    vibeCategory: 'catalyst'
  },
  {
    id: 'parrhesia',
    word: 'Parrhesia',
    phonetic: '/pəˈriː.zi.ə/',
    partOfSpeech: 'noun',
    definition: 'You say the truth, even when it is hard.',
    traits: ['Direct communicator', 'Zero flattery', 'Pure honesty'],
    vibeCategory: 'catalyst'
  },

  // The Resilient & Transmuted Souls
  {
    id: 'kintsugi',
    word: 'Kintsugi',
    phonetic: '/kɪnˈtsuː.ɡi/',
    partOfSpeech: 'noun',
    definition: 'Hard times made you stronger.',
    traits: ['Rebuilt from zero', 'Resilient earner', 'Grounded survivor'],
    vibeCategory: 'resilient'
  },
  {
    id: 'invictus',
    word: 'Invictus',
    phonetic: '/ɪnˈvɪk.təs/',
    partOfSpeech: 'adjective',
    definition: 'You bend, but you do not break.',
    traits: ['Tough as nails', 'Provides under stress', 'Never quits'],
    vibeCategory: 'resilient'
  },
  {
    id: 'metanoia',
    word: 'Metanoia',
    phonetic: '/ˌmɛt.əˈnɔɪ.ə/',
    partOfSpeech: 'noun',
    definition: 'You have changed how you live, for the better.',
    traits: ['Evolved habits', 'Intentional living', 'Forward focused'],
    vibeCategory: 'resilient'
  },

  // The Harmony & Balance Seekers
  {
    id: 'eudaimonia',
    word: 'Eudaimonia',
    phonetic: '/juː.daɪˈmoʊ.ni.ə/',
    partOfSpeech: 'noun',
    definition: 'You want a life that is good, not just fun.',
    traits: ['Holistic wealth', 'Peace of mind', 'Sustainable pace'],
    vibeCategory: 'balanced'
  },
  {
    id: 'lagom',
    word: 'Lagom',
    phonetic: '/ˈlɑː.ɡɔːm/',
    partOfSpeech: 'adverb',
    definition: 'You like just enough, not too much.',
    traits: ['Minimalist spender', 'Rejects flex culture', 'Clean life'],
    vibeCategory: 'balanced'
  },
  {
    id: 'equanimity',
    word: 'Equanimity',
    phonetic: '/ˌɛk.wəˈnɪm.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'You stay level in good times and bad.',
    traits: ['Steadfast earner', 'Calm investor', 'Unshakable core'],
    vibeCategory: 'balanced'
  }
];

type Category = FrequencyWord['vibeCategory'];

const WEIGHTS: Record<string, Record<string, Category>> = {
  eksay: { daily: 'catalyst', ironic: 'intuitive', never: 'disciplined', observe: 'solitary' },
  friday: { outside: 'catalyst', negotiate: 'intuitive', excuse: 'balanced', ignore: 'solitary' },
  loan: { send_gift: 'empathetic', terms: 'disciplined', excuse: 'balanced', never_lend: 'resilient' },
  windfall: { hide: 'disciplined', treat: 'balanced', invest: 'visionary', share: 'empathetic' },
  sunday: { solitude: 'solitary', deep_talk: 'empathetic', planning: 'visionary', vibes: 'resilient' },
  monthend: { bills: 'resilient', vibes: 'catalyst', home: 'empathetic', never: 'disciplined' },
  hustle: { numbers: 'disciplined', allin: 'catalyst', small: 'balanced', no: 'solitary' },
  phone: { keep: 'balanced', save: 'disciplined', credit: 'catalyst', now: 'intuitive' },
  chilimba: { in: 'empathetic', alone: 'solitary', invest: 'visionary', gone: 'intuitive' },
  family: { some: 'balanced', all: 'empathetic', honest: 'intuitive', budget: 'visionary' },
};

// The most frequent category wins; the same answers always give the same word.
export function determineFrequencyWord(answers: Record<string, string>): FrequencyWord {
  const tally = new Map<Category, number>();
  let key = '';
  for (const [question, weights] of Object.entries(WEIGHTS)) {
    key += `${answers[question]}|`;
    const c = weights[answers[question]];
    if (c) tally.set(c, (tally.get(c) || 0) + 1);
  }
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (Math.imul(hash, 31) + key.charCodeAt(i)) >>> 0;
  const best = Math.max(0, ...tally.values());
  const top = [...tally.keys()].filter((c) => tally.get(c) === best);
  const category = top[hash % top.length] ?? 'balanced';
  const pool = FREQUENCY_WORDS.filter((w) => w.vibeCategory === category);
  return pool[(hash >>> 3) % pool.length];
}

/** Dictionary meanings, shown on the share card. */
export const MEANINGS: Record<string, string> = {
  'Sonder': 'the realisation that each passer-by has a life as vivid as your own',
  'Solivagant': 'one who wanders alone',
  'Clinomania': 'an intense desire to stay in bed',
  'Numinous': 'having a deeply spiritual or mysterious quality',
  'Chrysalism': 'the calm of being indoors during a thunderstorm',
  'Vellichor': 'the wistfulness of second-hand bookshops',
  'Kenopsia': 'the eerie quiet of a place that is usually full of people',
  'Altschmerz': 'weariness with the same old problems you have always had',
  'Ataraxia': 'a state of calm, untroubled by worry',
  'Sisu': 'a Finnish word for grit and courage when the odds are against you',
  'Aequitas': 'the Latin ideal of fairness and even-handedness',
  'Phronesis': 'practical wisdom; good judgement in action',
  'Meraki': 'doing something with soul, love and creativity',
  'Anchorage': 'a safe place where a ship can hold steady',
  'Sehnsucht': 'a deep longing for something hard to name',
  'Anemoia': 'nostalgia for a time you never knew',
  'Novaturient': 'desiring powerful change in one’s life',
  'Kairós': 'the right or opportune moment to act',
  'Elysian': 'blissful; like paradise',
  'Ubuntu': 'the belief that a person is a person through other people',
  'Kvell': 'to burst with pride at someone’s success',
  'Philocalist': 'a lover of beauty; one who finds it in all things',
  'Agape': 'selfless love that asks for nothing in return',
  'Sophrosyne': 'healthy self-control, balance and good sense',
  'Perspicacity': 'keen insight; the ability to see clearly',
  'Sagacity': 'sound judgement and wisdom',
  'Lucidity': 'clearness of thought',
  'Autarky': 'self-sufficiency; independence',
  'Apoleipis': 'an ancient Greek word for leaving or departure',
  'Parrhesia': 'the courage to speak frankly',
  'Kintsugi': 'the Japanese art of mending broken pottery with gold',
  'Invictus': 'Latin for unconquered',
  'Metanoia': 'a profound change of heart or way of life',
  'Eudaimonia': 'human flourishing; living well',
  'Lagom': 'the Swedish idea of just the right amount',
  'Equanimity': 'calmness and composure, especially under strain',
};

/** One emoji that pictures each word. */
export const WORD_EMOJI: Record<string, string> = {
  'Sonder': '👀',
  'Solivagant': '🚶🏽',
  'Clinomania': '😴',
  'Numinous': '✨',
  'Chrysalism': '🌧️',
  'Vellichor': '📚',
  'Kenopsia': '🏙️',
  'Altschmerz': '🔁',
  'Ataraxia': '🧘🏽',
  'Sisu': '💪🏽',
  'Aequitas': '⚖️',
  'Phronesis': '🧠',
  'Meraki': '🎨',
  'Anchorage': '⚓',
  'Sehnsucht': '🌌',
  'Anemoia': '📻',
  'Novaturient': '🦋',
  'Kairós': '⏳',
  'Elysian': '🌤️',
  'Ubuntu': '🤝🏽',
  'Kvell': '🥹',
  'Philocalist': '🫂',
  'Agape': '💛',
  'Sophrosyne': '🍃',
  'Perspicacity': '🔍',
  'Sagacity': '🦉',
  'Lucidity': '💡',
  'Autarky': '🏝️',
  'Apoleipis': '🚪',
  'Parrhesia': '🗣️',
  'Kintsugi': '🏺',
  'Invictus': '🛡️',
  'Metanoia': '🌱',
  'Eudaimonia': '🌻',
  'Lagom': '☕',
  'Equanimity': '🌊',
};
