import { useEffect, useMemo, useState } from 'react';
import { AboutYou } from '@/components/AboutYou';
import { TwinRequests } from '@/components/twin/TwinRequests';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { WhatsAppReminderPopup } from '@/components/learning/WhatsAppReminderBanner';
import {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from '@/components/ui/drawer';
import { 
  Compass, 
  Check, 
  Play, 
  Trophy, 
  Lock, 
  Clock, 
  ArrowRight, 
  User, 
  Users,
  CheckCircle2,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Layers,
  BookOpen,
  Unlock
} from 'lucide-react';
import { getLearnerGreeting, Gender, GreetingTone } from '@/lib/greetings';
import { GROUPS, roadmap, freeSlug, saveLocal, type Scores, type GroupId } from '@/lib/placement';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { LearningModule } from '@/lib/modules';
import { getAccess } from '@/lib/access';
import { CoinStreak } from '@/components/learning/CoinStreak';
import { SkillsDrawer } from '@/components/simulator/SkillsDrawer';
import { InstallPrompt } from '@/components/learning/InstallPrompt';
import { HowItWorks } from '@/components/learning/HowItWorks';
import { FriendsCircle } from '@/components/community/FriendsCircle';

type ModuleWithCover = LearningModule & { cover_image_url?: string | null };
type Prog = {
  module_slug: string;
  sections_done: number;
  sections_total: number;
  completed_at: string | null;
  certificate_claimed_at?: string | null;
};
type NodeState = 'done' | 'next' | 'progress' | 'upcoming';

// Thematic color palettes per category as requested:
// Foundations: Green | 1: Blue | 2: Orange | 3: Dark Green | 4: Pink | Business: Sky Blue | Explainers: Navy Blue | Advanced: Dark Blue
const PHASE_THEMES: Record<string, { bg: string; border: string; accent: string; badge: string; pill: string }> = {
  'Foundations': {
    bg: 'from-emerald-950 via-emerald-900 to-teal-950',
    border: 'border-emerald-700/60 hover:border-emerald-500/80',
    accent: 'text-emerald-300',
    badge: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300',
    pill: 'bg-emerald-600 text-white',
  },
  'Level 1': {
    bg: 'from-blue-950 via-blue-900 to-indigo-950',
    border: 'border-blue-700/60 hover:border-blue-500/80',
    accent: 'text-blue-300',
    badge: 'bg-blue-500/20 border-blue-500/40 text-blue-300',
    pill: 'bg-blue-600 text-white',
  },
  'Level 2': {
    bg: 'from-orange-950 via-amber-900 to-stone-950',
    border: 'border-orange-600/60 hover:border-orange-500/80',
    accent: 'text-orange-300',
    badge: 'bg-orange-500/20 border-orange-500/40 text-orange-300',
    pill: 'bg-orange-600 text-white',
  },
  'Level 3': {
    bg: 'from-teal-950 via-emerald-950 to-slate-950',
    border: 'border-teal-800/60 hover:border-teal-600/80',
    accent: 'text-teal-300',
    badge: 'bg-teal-500/20 border-teal-500/40 text-teal-300',
    pill: 'bg-teal-600 text-white',
  },
  'Level 4': {
    bg: 'from-pink-950 via-rose-950 to-stone-950',
    border: 'border-pink-700/60 hover:border-pink-500/80',
    accent: 'text-pink-300',
    badge: 'bg-pink-500/20 border-pink-500/40 text-pink-300',
    pill: 'bg-pink-600 text-white',
  },
  'Business': {
    bg: 'from-sky-950 via-sky-900 to-slate-950',
    border: 'border-sky-700/60 hover:border-sky-500/80',
    accent: 'text-sky-300',
    badge: 'bg-sky-500/20 border-sky-500/40 text-sky-300',
    pill: 'bg-sky-600 text-white',
  },
  'Explainers': {
    bg: 'from-indigo-950 via-slate-950 to-blue-950',
    border: 'border-indigo-800/60 hover:border-indigo-600/80',
    accent: 'text-indigo-300',
    badge: 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300',
    pill: 'bg-indigo-600 text-white',
  },
  'Advanced': {
    bg: 'from-slate-950 via-blue-950 to-black',
    border: 'border-blue-900/60 hover:border-blue-700/80',
    accent: 'text-blue-200',
    badge: 'bg-blue-500/20 border-blue-500/40 text-blue-200',
    pill: 'bg-blue-600 text-white',
  },
};
 
const getThemeForCategory = (cat: string) => {
  const norm = cat.trim().toLowerCase();
  for (const [key, theme] of Object.entries(PHASE_THEMES)) {
    if (norm.includes(key.toLowerCase()) || key.toLowerCase().includes(norm)) {
      return theme;
    }
  }
  if (norm.includes('foundation')) return PHASE_THEMES['Foundations'];
  if (norm.includes('1')) return PHASE_THEMES['Level 1'];
  if (norm.includes('2')) return PHASE_THEMES['Level 2'];
  if (norm.includes('3')) return PHASE_THEMES['Level 3'];
  if (norm.includes('4')) return PHASE_THEMES['Level 4'];
  if (norm.includes('business')) return PHASE_THEMES['Business'];
  if (norm.includes('explainer')) return PHASE_THEMES['Explainers'];
  if (norm.includes('advance')) return PHASE_THEMES['Advanced'];
  return PHASE_THEMES['Foundations'];
};

// Preset rotation & displacement offsets for the resting jumbled pile (BibleProject style)
const JUMBLE_OFFSETS = [
  { rotate: -8, x: -18, y: 6 },
  { rotate: 5, x: 12, y: -4 },
  { rotate: -3, x: -4, y: 12 },
  { rotate: 9, x: 24, y: 4 },
  { rotate: -5, x: -10, y: -6 },
];
const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  'Foundations': 'Essential money habits, cash flow fundamentals, and a practical introduction to mobile money and daily budgeting.',
  'Level 1': 'Income streams, disciplined budgeting, separating needs from wants, and setting actionable financial goals.',
  'Level 2': 'Risk management, emergency reserves, insurance essentials, and shielding your household from financial shocks.',
  'Level 3': 'Taxation, formal financial planning, responsible borrowing, and navigating investment avenues.',
  'Level 4': 'Retirement readiness, estate planning, intergenerational wealth transfer, and long-term independence.',
  'Business': 'Separating personal and business cash, managing working capital, cash flow forecasting, and pricing.',
  'Explainers': 'Bite-sized breakdowns of modern financial systems, regulatory bodies, and economic principles.',
  'Advanced': 'Sophisticated wealth strategies, hedging against inflation, and strategic asset allocation.',
};

const getCategoryDescription = (cat: string) => {
  const norm = cat.trim().toLowerCase();
  for (const [key, desc] of Object.entries(CATEGORY_DESCRIPTIONS)) {
    if (norm.includes(key.toLowerCase()) || key.toLowerCase().includes(norm)) {
      return desc;
    }
  }
  return 'Curated lessons to build financial instincts and advise your Protégé.';
};
const getEstimatedMinutes = (slug: string): number => {
  const norm = slug.toLowerCase();
  if (norm.includes('foundation') || norm.includes('1-1') || norm.includes('1-2')) return 7;
  if (norm.includes('budget') || norm.includes('saving') || norm.includes('mobile-money')) return 8;
  if (norm.includes('business') || norm.includes('pricing') || norm.includes('capital')) return 11;
  if (norm.includes('invest') || norm.includes('tax') || norm.includes('estate') || norm.includes('pension')) return 13;
  if (norm.includes('debt') || norm.includes('kaloba') || norm.includes('risk') || norm.includes('emergency')) return 9;
  
  // Deterministic fallback between 8 and 12 minutes based on slug character code
  let hash = 0;
  for (let i = 0; i < slug.length; i++) hash += slug.charCodeAt(i);
  return 8 + (hash % 5);
};

export default function ModulesList() {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const [mods, setMods] = useState<ModuleWithCover[]>([]);
  const [prog, setProg] = useState<Record<string, Prog>>({});
  const [loading, setLoading] = useState(true);
  const [paid, setPaid] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);
  const [scores, setScores] = useState<Scores | null>(null);
  const navigate = useNavigate();
  const [userName, setUserName] = useState<string>('');
  useEffect(() => { if (user) (supabase as any).rpc('ping_activity').then(() => {}); }, [user]);
  const [gender, setGender] = useState<Gender>(null);
  const [greetingTone, setGreetingTone] = useState<GreetingTone>('friendly');
  const [expandedPhases, setExpandedPhases] = useState<Record<string, boolean>>({});
  const [hoveredPhase, setHoveredPhase] = useState<string | null>(null);
const [studyCircleOpen, setStudyCircleOpen] = useState(false); // Closed by default
const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
 // Closed by default
  const [customGreeting, setCustomGreeting] = useState<{ prefix: string; subtitle: string } | null>(null);

  const greetingData = useMemo(() => {
    return getLearnerGreeting(userName, gender, greetingTone);
  }, [userName, gender, greetingTone]);
  const [params] = useSearchParams();

  useEffect(() => {
    if (authLoading) return;
    (async () => {
      const { data } = await supabase
        .from('learning_modules')
        .select('*')
        .eq('is_published', true)
        .order('sort_order');
      setMods((data as ModuleWithCover[]) || []);

      if (user) {
        const initialName = (user.user_metadata?.full_name || user.user_metadata?.name || '').trim();
        if (initialName) setUserName(initialName.split(' ')[0]);

               // 1. Keep this existing block (loads learner's name, gender, tone):
        supabase
          .from('profiles')
          .select('display_name, full_name, gender, greeting_tone')
          .eq('user_id', user.id)
          .maybeSingle()
          .then(({ data }: any) => {
            const raw = data?.display_name || data?.full_name || initialName;
            if (raw) setUserName(raw.trim().split(' ')[0]);
            if (data?.gender) setGender(data.gender);
            if (data?.greeting_tone) setGreetingTone(data.greeting_tone);
          });

        // 2. Paste the new snippet right here:
              supabase
          .from('learner_greetings' as any)
          .select('headline_prefix, subtitle, time_of_day, gender, tone')
          .eq('is_active', true)
          .then(({ data }: any) => {
            if (!data || data.length === 0) return;
            const hour = new Date().getHours();
            const timeWord = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';

            const matching = data.filter((g: any) => {
              const timeMatch = g.time_of_day === 'any' || g.time_of_day === timeWord;
              const genderMatch = g.gender === 'all' || (gender && g.gender === gender);
              const toneMatch = g.tone === 'both' || g.tone === greetingTone;
              return timeMatch && genderMatch && toneMatch;
            });

            if (matching.length > 0) {
              const picked = matching[Math.floor(Math.random() * matching.length)];
              setCustomGreeting({
                prefix: picked.headline_prefix,
                subtitle: picked.subtitle,
              });
            }
          });


        const { data: p } = await supabase
          .from('module_progress')
          .select('module_slug,sections_done,sections_total,completed_at')
          .eq('user_id', user.id);
        const map: Record<string, Prog> = {};
        (p || []).forEach((r: any) => (map[r.module_slug] = r));
        setProg(map);

        const acc = await getAccess(user.id);
        setPaid(acc.paid);
        setDaysRemaining(acc.paid ? acc.daysRemaining : 0);

        const { data: pr } = await supabase
          .from('placement_results')
          .select('scores,created_at')
          .eq('user_id', user.id)
          .eq('server_scored', true)
          .order('created_at', { ascending: false })
          .limit(1);

        if (pr && pr[0]) {
          const sc = pr[0].scores as unknown as Scores;
          setScores(sc);
          saveLocal({ scores: sc, ts: Date.parse(pr[0].created_at) });
        } else if (!params.get('skip')) {
          navigate('/diagnostic', { replace: true });
          return;
        }
      } else if (!params.get('skip')) {
        navigate('/diagnostic', { replace: true });
        return;
      }
      setLoading(false);
    })();
  }, [user, authLoading]);

  // Helper to determine if a module is finished
 const isModuleDone = (slug: string) => {
  const p = prog[slug];
  if (!p) return false;
  return Boolean(p.completed_at || p.certificate_claimed_at);
};

  // Base grouping & ordering based on placement roadmap or default syllabus
  const rawGroups = useMemo(() => {
    const g: Record<string, ModuleWithCover[]> = {};
    mods.forEach((m) => (g[m.category] = g[m.category] || []).push(m));
    const entries = Object.entries(g);
    if (!scores) return entries.map(([c, l]) => ({ cat: c, list: l }));
    const r = roadmap(scores);
    const catOf = (gid: GroupId) => GROUPS[gid].category;
    const rank = (c: string) => {
      const i = r.order.findIndex((gid) => catOf(gid) === c);
      return i < 0 ? 100 : i;
    };
    return entries
      .sort((a, b) => rank(a[0]) - rank(b[0]))
      .map(([c, l]) => ({ cat: c, list: l }));
  }, [mods, scores]);

  // Map each category to its canonical phase number (e.g. Foundations = Phase 1)
  const phaseNumberMap = useMemo(() => {
    const map: Record<string, number> = {};
    rawGroups.forEach((g, idx) => {
      map[g.cat] = idx + 1;
    });
    return map;
  }, [rawGroups]);

  // First unfinished lesson along the path
  const nextSlug = useMemo(() => {
    for (const g of rawGroups) {
      for (const m of g.list) if (!isModuleDone(m.slug)) return m.slug;
    }
    return null;
  }, [rawGroups, prog]);

  // Reorder groups: Incomplete/Active phases first, completed phases rest at the bottom
  const groups = useMemo(() => {
    const activeAndUpcoming: typeof rawGroups = [];
    const completed: typeof rawGroups = [];

    rawGroups.forEach((g) => {
      const isComplete = g.list.length > 0 && g.list.every((m) => isModuleDone(m.slug));
      if (isComplete) {
        completed.push(g);
      } else {
        activeAndUpcoming.push(g);
      }
    });

    return [...activeAndUpcoming, ...completed];
  }, [rawGroups, prog]);

  const free = scores ? freeSlug(scores) : '';
  const isLocked = (slug: string) => !isAdmin && !paid && slug !== free;
  const total = mods.length;
  const done = mods.filter((m) => isModuleDone(m.slug)).length;
  const pctAll = total ? Math.round((done / total) * 100) : 0;
  const nextMod = mods.find((m) => m.slug === nextSlug);
  const nextIsLocked = nextMod ? isLocked(nextMod.slug) : false;

   const stateOf = (m: LearningModule): NodeState => {
    if (isModuleDone(m.slug)) return 'done';
    if (m.slug === nextSlug) return 'next';
    const p = prog[m.slug];
    if (p && p.sections_done > 0) return 'progress';
    return 'upcoming';
  };


  const getLessonTag = (slug: string, idx: number) => {
    const match = slug.match(/module-(.*)/);
    return match ? match[1].toUpperCase() : String(idx + 1).padStart(2, '0');
  };

  const togglePhase = (cat: string) => {
    setExpandedPhases((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const nextModTheme = nextMod ? getThemeForCategory(nextMod.category) : null;

  return (
    <Layout>
      {user && <TwinRequests />}
      {user && <AboutYou userId={user.id} />}
      {/* Editorial Header */}
      <section className="border-b border-border bg-gradient-to-b from-card via-background to-background">
        <div className="container mx-auto px-4 pt-10 pb-8 max-w-6xl">
      
          {/* Hero Content: Personalized Greeting & Spotlight */}
        <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-3">
                          <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-bold uppercase tracking-widest text-primary flex items-center gap-1.5">
                  FinLit Path
                </p>
                <SkillsDrawer scores={scores} user={user} />
              </div>


                    <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-foreground leading-[1.15]">
                {user && userName ? (
                  <>
                    {customGreeting ? customGreeting.prefix : greetingData.headlinePrefix}, <span className="text-primary">{greetingData.learnerName}</span>{greetingData.punctuation}
                    <span className="block text-2xl md:text-3xl font-semibold text-muted-foreground mt-1">
                      {done === 0 
                        ? 'Welcome to your path.' 
                        : done === total 
                        ? 'Zambia Ku Chalo!!!' 
                        : (customGreeting ? customGreeting.subtitle : greetingData.subtitle)}
                    </span>
                  </>
                ) : (
                  <>
                    {done === 0 ? 'Start your journey.' : done === total ? 'Path complete!' : 'Keep your momentum.'}
                  </>
                )}
              </h1>


              <p className="text-muted-foreground text-sm md:text-base max-w-lg leading-relaxed">
                {done === 0
                  ? 'Practical financial literacy built for everyone in Zambia. Master money decisions, then guide your Protégé.'
                  : `You’ve completed ${done} of ${total} lessons. Pick up right here to keep your streak and sharpen your money decisions.`}
              </p>

                       {/* Progress Meter */}
              <div className="pt-2 max-w-md">
                <div className="flex justify-between text-xs text-muted-foreground font-medium mb-1.5">
                  <span>Journey Progress</span>
                  <span className="font-semibold text-foreground">{pctAll}%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <motion.div
                    className="h-full bg-primary rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${pctAll}%` }}
                    transition={{ duration: 1, ease: 'easeOut' }}
                  />
                </div>
                           

              </div>
            </div>
        

            {/* Spotlight Card with Corner Cover Image on the Action Button */}
            <div className="lg:col-span-6">
              {nextMod ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4 }}
                  className="relative group rounded-3xl border border-primary/30 bg-gradient-to-br from-card via-card to-primary/5 p-6 md:p-8 shadow-xl shadow-primary/5 hover:border-primary/50 transition-all"
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-3 py-1 rounded-full">
                      <Play className="w-3 h-3 fill-current" /> Up Next
                    </span>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
  <Clock className="w-3.5 h-3.5" /> ~ {getEstimatedMinutes(nextMod.slug)} min
</span>

                  </div>

                  <h2 className="text-xl md:text-2xl font-bold text-foreground group-hover:text-primary transition-colors">
                    {nextMod.title}
                  </h2>
                  <p className="text-sm text-muted-foreground mt-2 line-clamp-2">
                    {nextMod.description || 'Master this module to unlock practical insights and guide your Protégé.'}
                  </p>

                  {/* Corner Thumbnail + Vibrant Continue Button */}
                  <div className="mt-6 pt-4 border-t border-border/60 flex items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      {prog[nextMod.slug]?.sections_done ? `${prog[nextMod.slug].sections_done} sections read` : 'Ready to begin'}
                    </span>

                   <Link to={nextIsLocked ? '/pricing' : `/modules/${nextMod.slug}`} className="w-full sm:w-auto">
                      <div className="group/btn relative flex items-center justify-between sm:justify-start gap-3 rounded-full pl-2 pr-5 py-2 text-white shadow-lg shadow-emerald-950/20 hover:shadow-emerald-900/40 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 border border-emerald-400/30 transition-all duration-200 active:scale-[0.98]">
                        <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-white/30 shrink-0 bg-slate-900 shadow-xs">
                          {nextMod.cover_image_url ? (
                            <img src={nextMod.cover_image_url} alt={nextMod.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className={`w-full h-full bg-gradient-to-br ${nextModTheme?.bg || 'from-emerald-900 to-teal-950'}`} />
                          )}
                        </div>

                        <div className="flex flex-col text-left pr-1">
                          <span className="text-[10px] uppercase font-bold text-emerald-200/90 tracking-wider">
                            {nextIsLocked ? 'Locked' : 'Resume'}
                          </span>
                          <span className="text-sm font-bold tracking-tight text-white leading-tight">
                            {nextIsLocked ? 'Unlock Access (K20)' : `Lesson ${getLessonTag(nextMod.slug, 0)}`}
                          </span>
                        </div>

                        <ArrowRight className="w-4 h-4 ml-1 text-white group-hover/btn:translate-x-0.5 transition-transform shrink-0" />
                      </div>
                    </Link>
                  </div>
                </motion.div>
              ) : (
                <div className="rounded-3xl border border-border bg-card p-6 md:p-8 text-center space-y-3">
                  <Trophy className="w-12 h-12 text-primary mx-auto" />
                  <h3 className="text-lg font-bold text-foreground">You finished all available lessons!</h3>
                                   <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    Review completed modules anytime or jump into the Skills Lab{' '}
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 leading-none inline-block align-middle">
                      Beta
                    </span>{' '}
                    to test your financial instincts in real-world scenarios.
                  </p>

                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Course Path: Portrait Cards & Comprehensive Sidebar */}
      <section className="container mx-auto px-4 pt-12 pb-24 lg:pb-12 max-w-6xl grid lg:grid-cols-[1fr_330px] gap-12">
        {/* Collection Deck Grid */}
        <div className="space-y-6">
          {user && paid && daysRemaining !== null && daysRemaining <= 7 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-5 text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="font-semibold text-sm flex items-center gap-2">
                  <span>⏳</span>
                  <span>{daysRemaining === 0 ? 'Subscription expires today' : `${daysRemaining} days remaining`}</span>
                </p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Renew early to keep your full access. <strong>30 days will be added on top of whatever days you have left!</strong>
                </p>
              </div>
                          <Link to="/pricing">
                <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white shrink-0 rounded-full px-5 shadow-sm">
                  Renew K20 (+30 Days)
                </Button>
              </Link>
            </motion.div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-96 bg-muted/60 animate-pulse rounded-3xl" />
              <div className="h-96 bg-muted/60 animate-pulse rounded-3xl" />
              <div className="h-96 bg-muted/60 animate-pulse rounded-3xl" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {groups.map((g) => {
                const isExpanded = !!expandedPhases[g.cat];
                const isHovered = hoveredPhase === g.cat;
                const gDone = g.list.filter((m) => isModuleDone(m.slug)).length;
                const isChapterComplete = gDone === g.list.length && g.list.length > 0;
                const hasActiveNext = g.list.some((m) => m.slug === nextSlug);
                const theme = getThemeForCategory(g.cat);
                const phaseNum = phaseNumberMap[g.cat] || 1;

                // The main active level is featured (wider span)
                const isFeatured = hasActiveNext;

                return (
                  <motion.div
                    key={g.cat}
                    layout
                    onHoverStart={() => setHoveredPhase(g.cat)}
                    onHoverEnd={() => setHoveredPhase(null)}
                    className={`relative rounded-3xl border transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-xl ${theme.border} ${
                      isFeatured ? 'md:col-span-2 ring-2 ring-primary/40 shadow-2xl' : 'col-span-1'
                    } bg-gradient-to-br ${theme.bg}`}
                    style={{ minHeight: isExpanded ? 'auto' : isFeatured ? '480px' : '440px' }}
                  >
                    {/* Atmospheric background glow */}
                    <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-white/5 blur-3xl pointer-events-none" />

                    {/* Top Phase Header: Redundant tag pills removed */}
                    <div className="relative z-10 p-6 md:p-8 space-y-3">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          {/* Apple-style Phase Counter */}
                          <span className="inline-flex items-center text-[11px] font-medium tracking-tight text-white/70 bg-white/[0.06] backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
                            Phase {phaseNum}
                          </span>
                        </div>

                        {/* Status Pill */}
                        {isChapterComplete ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 bg-emerald-500/10 backdrop-blur-md border border-emerald-400/20 px-3 py-1 rounded-full shadow-[inset_0_1px_0_rgba(52,211,153,0.2)]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            Complete
                          </span>
                        ) : hasActiveNext ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white bg-white/[0.12] backdrop-blur-md border border-white/20 px-3 py-1 rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_6px_rgba(16,185,129,0.9)] animate-pulse" />
                            Current Level
                          </span>
                        ) : (
                          <span className="text-[11px] text-white/60 font-medium tracking-tight px-2 py-0.5">
                            {gDone} / {g.list.length} done
                          </span>
                        )}
                      </div>

                      <h2 className={`font-black tracking-tight text-white ${isFeatured ? 'text-2xl md:text-3xl' : 'text-xl md:text-2xl'}`}>
                        {g.cat}
                      </h2>
                       <p className="text-xs md:text-sm text-white/70 max-w-md">
    {getCategoryDescription(g.cat)}
  </p>
                    </div>

                    {/* Jumbled Cover Art Deck (BibleProject Style) */}
                    <div className="relative z-10 px-6 py-4 flex-1 flex items-center justify-center min-h-[220px]">
                      {/* Interactive Jumbled Pile (when resting or not fully expanded) */}
                      {!isExpanded && (
                        <div 
                          onClick={() => togglePhase(g.cat)}
                          className="relative w-full max-w-sm h-48 cursor-pointer flex items-center justify-center select-none"
                        >
                          {g.list.slice(0, 5).map((m, mIdx) => {
                            const offset = JUMBLE_OFFSETS[mIdx % JUMBLE_OFFSETS.length];
                            const isNext = m.slug === nextSlug;
                         const isDone = isModuleDone(m.slug);

                            // When hovered, the stack separates into an ordered fan
                            const hoverSpreadX = (mIdx - (Math.min(g.list.length, 5) - 1) / 2) * 44;
                            const hoverRotate = (mIdx - (Math.min(g.list.length, 5) - 1) / 2) * 5;

                            return (
                              <motion.div
                                key={m.id}
                                animate={{
                                  x: isHovered ? hoverSpreadX : offset.x,
                                  y: isHovered ? -8 : offset.y,
                                  rotate: isHovered ? hoverRotate : offset.rotate,
                                  scale: isHovered ? 1.05 : 1,
                                }}
                                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                                className={`absolute w-28 sm:w-32 h-40 sm:h-44 rounded-2xl overflow-hidden border-2 shadow-2xl bg-slate-900 ${
                                  isNext 
                                    ? 'border-emerald-400 ring-2 ring-emerald-400/50 z-20' 
                                    : isDone
                                    ? 'border-white/30 z-10'
                                    : 'border-white/20'
                                }`}
                                style={{ zIndex: isNext ? 20 : 10 - mIdx }}
                              >
                                {m.cover_image_url ? (
                                  <img 
                                    src={m.cover_image_url} 
                                    alt={m.title} 
                                    className="w-full h-full object-cover" 
                                  />
                                ) : (
                                  <div className={`w-full h-full bg-gradient-to-br ${theme.bg} p-2 flex flex-col justify-between`}>
                                    <span className="text-[10px] font-mono font-bold text-white/50">
                                      {getLessonTag(m.slug, mIdx)}
                                    </span>
                                    <BookOpen className="w-6 h-6 text-white/30 self-center" />
                                    <span className="text-[9px] font-bold text-white/80 line-clamp-2">
                                      {m.title}
                                    </span>
                                  </div>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                                
                                <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between">
                                  <span className="text-[10px] font-mono font-bold text-white/90">
                                    {getLessonTag(m.slug, mIdx)}
                                  </span>
                                  {isDone && (
                                    <Check className="w-3 h-3 text-emerald-400 stroke-[3]" />
                                  )}
                                  {isNext && (
                                    <Play className="w-2.5 h-2.5 text-emerald-300 fill-current" />
                                  )}
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      )}

                      {/* Expanded View: Ordered Selection Grid */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 12 }}
                            transition={{ duration: 0.25 }}
                            className="w-full grid sm:grid-cols-2 gap-3 py-2"
                          >
                            {g.list.map((m, mIdx) => {
                              const st = stateOf(m);
                              const p = prog[m.slug];
                              const pct = p && p.sections_total ? Math.round((p.sections_done / p.sections_total) * 100) : 0;
                              const locked = isLocked(m.slug);
                              const lessonCode = getLessonTag(m.slug, mIdx);

                              return (
                                <Link
                                  key={m.id}
                                  to={`/modules/${m.slug}`}
                                  className={`group/mod relative flex flex-col justify-between rounded-2xl border text-left p-3.5 transition-all duration-200 backdrop-blur-md overflow-hidden ${
                                    st === 'next'
                                      ? 'border-emerald-400/80 bg-black/60 shadow-lg ring-1 ring-emerald-400/40'
                                      : st === 'done'
                                      ? 'border-white/20 bg-black/40 hover:bg-black/60'
                                      : 'border-white/10 bg-black/30 hover:bg-black/50'
                                  }`}
                                >
                                  {/* Background artwork */}
                                  {m.cover_image_url && (
                                    <img 
                                      src={m.cover_image_url} 
                                      alt={m.title} 
                                      className="absolute inset-0 w-full h-full object-cover opacity-20 group-hover/mod:opacity-30 group-hover/mod:scale-105 transition-all duration-300 pointer-events-none" 
                                    />
                                  )}

                                  <div className="relative z-10 flex items-start justify-between gap-2 mb-2">
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-white/90 bg-white/10 px-2 py-0.5 rounded-full border border-white/10">
                                      {lessonCode}
                                    </span>

                               <div>
  {st === 'done' ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white bg-emerald-600/90 border border-emerald-400/30 px-2 py-0.5 rounded-full">
      <Check className="w-2.5 h-2.5 stroke-[3]" /> Done
    </span>

  ) : !paid && m.slug === free ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-primary/90 border border-primary/30 px-2 py-0.5 rounded-full">
      Free
    </span>
  ) : locked ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-white/90 bg-black/60 border border-white/15 px-2 py-0.5 rounded-full">
      <Lock className="w-2.5 h-2.5" /> Locked
    </span>
  ) : pct > 0 ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-emerald-600/80 border border-emerald-400/40 px-2.5 py-0.5 rounded-full shadow-xs">
      {st === 'next' ? `Resume · ${pct}%` : `${pct}%`}
    </span>
  ) : st === 'next' ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-white bg-emerald-600 border border-emerald-400/40 px-2 py-0.5 rounded-full">
      Start
    </span>
  ) : null}

                                    </div>
                                  </div>

                                  <div className="relative z-10 space-y-1">
                                    <h3 className="text-xs sm:text-sm font-bold text-white leading-tight line-clamp-2">
                                      {m.title}
                                    </h3>
                                    <div className="pt-2 flex items-center justify-between text-[10px] text-white/70">
                                    <span>~ {getEstimatedMinutes(m.slug)} min</span>
                                      <span className="font-semibold text-white group-hover/mod:translate-x-0.5 transition-transform flex items-center gap-0.5">
                                        {st === 'done' ? 'Review' : st === 'next' ? 'Continue' : locked ? 'Unlock' : 'Start'}
                                        <ArrowRight className="w-3 h-3" />
                                      </span>
                                    </div>
                                  </div>
                                </Link>
                              );
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Bottom Action Footer */}
                    <div className="relative z-10 p-6 border-t border-white/15 flex items-center justify-between gap-4 bg-black/20 backdrop-blur-sm">
                      <button
                        type="button"
                        onClick={() => togglePhase(g.cat)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-white transition-colors focus-visible:outline-none"
                      >
                        {isExpanded ? (
                          <>
                            <ChevronUp className="w-4 h-4" /> Close Collection
                          </>
                        ) : (
                          <>
                            <Layers className="w-4 h-4" /> Browse Modules ({g.list.length})
                          </>
                        )}
                      </button>

                      {hasActiveNext && nextMod && (
                        <Link to={nextIsLocked ? '/pricing' : `/modules/${nextMod.slug}`}>
                          <Button size="sm" className="rounded-full bg-white text-slate-950 hover:bg-white/90 font-bold text-xs shadow-md">
                            Continue <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Sidebar: Only visible on large screens */}
        <aside className="hidden lg:block space-y-4 lg:sticky lg:top-24 h-fit">
          {/* Learner Hub: Account, Placement & Guide */}
          <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-xl p-5 space-y-4 shadow-sm">
            {/* Account Quick Status */}
            <div className="flex items-center justify-between pb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-sm shadow-inner">
                  {userName ? userName.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground leading-tight">
                    {userName ? `${userName}'s Path` : 'Guest Learner'}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {user ? 'Signed In' : 'Progress saved on device'}
                  </p>
                </div>
              </div>

              {user ? (
                <Link to="/account">
                  <Button variant="ghost" size="sm" className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground rounded-full">
                    Account
                  </Button>
                </Link>
              ) : (
                <Link to="/login">
                  <Button variant="outline" size="sm" className="h-8 px-2.5 text-xs rounded-full">
                    Sign in
                  </Button>
                </Link>
              )}
            </div>

            {/* Diagnostic Placement Card */}
            <div className="rounded-2xl border border-border/70 bg-background/50 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-muted-foreground">Placement Status</span>
                <span className="text-[11px] font-bold text-primary">
                  {scores ? 'Custom Sequence' : 'Standard Sequence'}
                </span>
              </div>
              <Link to="/diagnostic" className="block">
                <Button variant="outline" size="sm" className="w-full text-xs justify-between rounded-full h-8 hover:bg-background">
                  <span className="flex items-center gap-1.5">
                    {scores && !paid ? <Lock className="w-3 h-3 text-muted-foreground" /> : <Compass className="w-3 h-3 text-primary" />}
                    {scores ? 'Retake Placement' : 'Take Placement Test'}
                  </span>
                  <ArrowRight className="w-3 h-3 text-muted-foreground" />
                </Button>
              </Link>
            </div>

            {/* How FinLit Works */}
            <HowItWorks />
          </div>

          {/* Collapsible Study Circle */}
          {user && (
            <div className="rounded-3xl border border-border/80 bg-card/60 backdrop-blur-xl overflow-hidden shadow-sm transition-all duration-200">
              <button
                type="button"
                onClick={() => setStudyCircleOpen(!studyCircleOpen)}
                className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors focus-visible:outline-none select-none"
                aria-expanded={studyCircleOpen}
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xs">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-foreground leading-tight">Study Circle</p>
                    <p className="text-[11px] text-muted-foreground">Buddies & study group</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-medium text-muted-foreground bg-muted/60 px-2.5 py-0.5 rounded-full border border-border/40">
                    {studyCircleOpen ? 'Collapse' : 'Expand'}
                  </span>
                  {studyCircleOpen ? (
                    <ChevronUp className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
              </button>

              <AnimatePresence>
                {studyCircleOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    className="border-t border-border/60 p-4 bg-background/30"
                  >
                    <FriendsCircle userId={user.id} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

         {/* Daily Momentum */}
<CoinStreak signedIn={!!user} />
<InstallPrompt />

        </aside>
      </section>

      {/* Mobile Apple-style Floating Trigger & Bottom Drawer */}
    <div className="lg:hidden fixed right-0 top-1/2 -translate-y-1/2 z-40">
        <Drawer open={mobileDrawerOpen} onOpenChange={setMobileDrawerOpen}>
          <DrawerTrigger asChild>
            <Button
              size="sm"
            className="rounded-l-2xl rounded-r-none border-r-0 shadow-lg bg-card/80 hover:bg-card/95 text-foreground border border-border/70 backdrop-blur-xl pl-2.5 pr-2 py-4 h-auto text-xs font-semibold flex flex-col items-center gap-2.5 active:pl-3 transition-all ring-1 ring-black/5"
            >
              <div className="w-6 h-6 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center text-primary">
                <Compass className="w-3.5 h-3.5" />
              </div>
              <span className="[writing-mode:vertical-rl]">Learner Hub</span>

            </Button>
          </DrawerTrigger>
          <DrawerContent className="max-h-[85vh] bg-card/95 backdrop-blur-2xl border-t border-border/80">
            <DrawerHeader className="pb-3 border-b border-border/60 text-left px-5 pt-2">
              <DrawerTitle className="text-sm font-bold text-foreground">Learner Hub & Tools</DrawerTitle>
              <DrawerDescription className="text-xs text-muted-foreground">
                Your study circle, progress momentum, placement, and tools
              </DrawerDescription>
            </DrawerHeader>
            <div className="overflow-y-auto p-4 space-y-4 pb-12">
              {/* Account & Placement */}
              <div className="rounded-3xl border border-border/80 bg-background/60 p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                      {userName ? userName.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-foreground leading-tight">
                        {userName ? `${userName}'s Path` : 'Guest Learner'}
                      </p>
                      <p className="text-[10px] text-muted-foreground">
                        {user ? 'Signed In' : 'Progress saved on device'}
                      </p>
                    </div>
                  </div>
                  {user ? (
                    <Link to="/account" onClick={() => setMobileDrawerOpen(false)}>
                      <Button variant="ghost" size="sm" className="h-7 px-2 text-xs rounded-full">
                        Account
                      </Button>
                    </Link>
                  ) : (
                    <Link to="/login" onClick={() => setMobileDrawerOpen(false)}>
                      <Button variant="outline" size="sm" className="h-7 px-2 text-xs rounded-full">
                        Sign in
                      </Button>
                    </Link>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] text-muted-foreground">Placement</span>
                  <Link to="/diagnostic" onClick={() => setMobileDrawerOpen(false)}>
                    <Button variant="outline" size="sm" className="h-7 text-xs rounded-full">
                      <Compass className="w-3 h-3 text-primary mr-1" />
                      {scores ? 'Retake' : 'Take Diagnostic'}
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Study Circle in Drawer */}
              {user && (
                <div className="rounded-3xl border border-border/80 bg-background/60 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="w-4 h-4 text-primary" />
                    <p className="text-xs font-bold text-foreground">Study Circle</p>
                  </div>
                  <FriendsCircle userId={user.id} />
                </div>
              )}

   {/* Momentum widgets */}
<CoinStreak signedIn={!!user} />
<HowItWorks />
<InstallPrompt />

            </div>
          </DrawerContent>
        </Drawer>
      </div>

      {/* Apple-styled Floating Reminder Popup */}
      <WhatsAppReminderPopup />

    </Layout>
  );
}
