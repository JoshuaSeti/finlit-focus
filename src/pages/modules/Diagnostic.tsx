import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { haptics } from '@/lib/haptics';
import { sounds } from '@/lib/sound';
import { CelebrationRibbons } from '@/components/CelebrationRibbons';
import { 
  Compass, 
  Clock, 
  ArrowRight, 
  Sparkles, 
  Gamepad2, 
  Wallet, 
  CheckCircle2, 
  PieChart,
  RefreshCw,
  BookOpen,
  Calendar,
  Zap
} from 'lucide-react';

import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import Paywall from '@/components/learning/Paywall';
import { getAccess } from '@/lib/access';
import {
  GROUPS,
  ORDER,
  SITUATIONS,
  TRAIT_DEFS,
  roadmap,
  saveLocal,
  computeCharacterResult,
  type PlacementSessionPayload,
  type PlacementSessionQuestion,
  type Situation,
  type TraitKey,
  type Scores,
  type CharacterResult
} from '@/lib/placement';


const emptyScores = (): Scores => Object.fromEntries(ORDER.map((g) => [g, { c: 0, t: 0 }])) as Scores;

interface WhatsAppBuddyStepProps {
  onNext: () => void;
}

const WhatsAppBuddyStep = ({ onNext }: WhatsAppBuddyStepProps) => {
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
 const botNumber = '260958213083';


  const handleConnectWhatsApp = async () => {
    const cleanDigits = phone.replace(/\D/g, '');
    const fullPhone = cleanDigits.startsWith('260')
      ? cleanDigits
      : cleanDigits.startsWith('0')
      ? `260${cleanDigits.slice(1)}`
      : `260${cleanDigits}`;

    if (fullPhone.length < 12) return;

    setSaving(true);
    try {
      // 1. Reliably link user_id to phone via the Security Definer RPC
      const { error: rpcErr } = await supabase.rpc('link_whatsapp_phone', {
        p_phone: fullPhone,
      });

      if (rpcErr) {
        console.error('Failed to link WhatsApp via RPC:', rpcErr);
      }

      // 2. Open WhatsApp with the prefill message Fin recognizes
      const prefill = `Hi Fin! 👋 I've connected my WhatsApp number to my FinLit account.`;
      const waUrl = `https://wa.me/260958213083?text=${encodeURIComponent(prefill)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
     } catch (err) {
      console.error('Failed to link WhatsApp:', err);
    } finally {
      localStorage.setItem('finlit_diagnostic_stage', 'age');
      setSaving(false);
      onNext();
    }
  };


  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md mx-auto p-6 bg-card rounded-2xl border border-border/60 shadow-sm space-y-6"
    >
      <div className="space-y-2 text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary text-2xl mb-1">
          💬
        </div>
        <h2 className="text-xl font-bold tracking-tight text-foreground">Meet Fin, Your WhatsApp Study Buddy</h2>
        <p className="text-sm text-muted-foreground">
          Fin delivers your certificates and answers your money questions anytime on WhatsApp.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          WhatsApp Phone Number
        </label>
        <div className="flex gap-2">
          <span className="inline-flex items-center px-3 rounded-lg bg-muted text-sm font-medium border border-border text-foreground">
            🇿🇲 +260
          </span>
          <input
            type="tel"
            inputMode="tel"
            placeholder="965 098 112"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
                </div>
      </div>

      <p className="text-xs text-muted-foreground text-center">
        When WhatsApp opens, tap send without changing the prefilled message so Fin can link your account.
      </p>

      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1.5 text-amber-900 dark:text-amber-200">
        <p className="font-semibold">⚠️ How WhatsApp conversation rules work:</p>
        <p>
          WhatsApp requires you to message Fin first. Fin can only respond when you reply to his messages.
        </p>
      </div>

      <div className="space-y-2 pt-2">
        <Button
          onClick={handleConnectWhatsApp}
          disabled={saving || phone.replace(/\D/g, '').length < 9}
          className="w-full rounded-full font-semibold"
        >
          Connect on WhatsApp & Start Diagnostic ›
        </Button>
        <Button
          variant="ghost"
          onClick={onNext}
          className="w-full text-xs text-muted-foreground hover:text-foreground"
        >
          Skip WhatsApp for now
        </Button>
      </div>
    </motion.div>
  );
};


const Diagnostic = () => {
  const { user, isAdmin, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();

  // Stages: intro -> age -> situation (Part A) -> scenarios (Part B) -> reality (Part C) -> done
 const [stage, setStage] = useState<'intro' | 'whatsapp' | 'age' | 'situation' | 'scenarios' | 'reality' | 'done'>('intro');
  const [showCelebration, setShowCelebration] = useState(false);  
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<'female' | 'male' | ''>('');
  const ageNum = parseInt(age, 10);
  const ageOk = ageNum >= 5 && ageNum <= 120;

  // State tracking
  const [situation, setSituation] = useState<Situation>(SITUATIONS[0]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [scenarioQuestions, setScenarioQuestions] = useState<PlacementSessionQuestion[]>([]);
  const [realityQuestions, setRealityQuestions] = useState<PlacementSessionQuestion[]>([]);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [realityIdx, setRealityIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [choices, setChoices] = useState<Record<string, number>>({});

  // Q4 Allocation State (Total = 100%)
  const [allocations, setAllocations] = useState({
    savings: 20,
    family: 20,
    wants: 20,
    investing: 20,
    debts: 20
  });

  const [groupScores, setGroupScores] = useState<Scores>(emptyScores());
  const [characterResult, setCharacterResult] = useState<CharacterResult | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [hadPrev, setHadPrev] = useState(false);
  const [paid, setPaid] = useState(false);
  const [daysRemaining, setDaysRemaining] = useState(0);
  const [accessLoading, setAccessLoading] = useState(true);
  const [hasWhatsApp, setHasWhatsApp] = useState(false);

  useEffect(() => {
    if (!user) {
      setAccessLoading(false);
      return;
    }

    let isMounted = true;

    (async () => {
      try {
        const [access, profileRes, waRes] = await Promise.all([
          getAccess(user.id),
          supabase.from('profiles').select('age, gender').eq('user_id', user.id).maybeSingle(),
          supabase.from('whatsapp_contacts').select('phone').eq('user_id', user.id).maybeSingle()
        ]);

        if (!isMounted) return;

        if (waRes.data?.phone) {
          setHasWhatsApp(true);
        }

        setPaid(access.paid);
        setDaysRemaining(access.daysRemaining);

        if (access.scores) {
          setHadPrev(true);
          setGroupScores(access.scores);
        } else {
          // Fallback check directly on placement_results
          const { data: pr } = await supabase
            .from('placement_results')
            .select('scores, created_at')
            .eq('user_id', user.id)
            .eq('server_scored', true)
            .order('created_at', { ascending: false })
            .limit(1);

          if (isMounted && pr && pr[0]?.scores) {
            const sc = pr[0].scores as unknown as Scores;
            setHadPrev(true);
            setGroupScores(sc);
            saveLocal({ scores: sc, ts: Date.parse(pr[0].created_at) });
          }
        }

        if (profileRes.data?.age) setAge(String(profileRes.data.age));
        if (profileRes.data?.gender === 'female' || profileRes.data?.gender === 'male') {
          setGender(profileRes.data.gender);
        }

        // Auto-resume if returning from WhatsApp or page reloaded
        const searchParams = new URLSearchParams(window.location.search);
        const isResuming = searchParams.get('resume') === '1' || searchParams.get('resume') === 'true';
        const savedStage = localStorage.getItem('finlit_diagnostic_stage');

        if (!access.scores && (isResuming || savedStage)) {
          if (savedStage && ['age', 'situation', 'scenarios', 'reality'].includes(savedStage)) {
            setStage(savedStage as any);
          } else if (waRes.data?.phone || isResuming) {
            setStage('age');
          }
        }
      } finally {
        if (isMounted) setAccessLoading(false);
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  const startIntake = () => {
    if (hasWhatsApp) {
      setStage('age');
      localStorage.setItem('finlit_diagnostic_stage', 'age');
    } else {
      setStage('whatsapp');
    }
  };

  const retakeLocked = !isAdmin && hadPrev && !paid && stage === 'intro';

    const submitAge = async () => {
    if (!ageOk || !user) return;
    haptics.tap();
    await supabase.from('profiles').update({ 
      age: ageNum, 
      gender: gender || null 
    } as any).eq('user_id', user.id);
    setStage('situation');
  };

  // 2. Select Life Situation (Part A) & open a server-randomized placement session
  const chooseSituation = async (s: Situation) => {
    haptics.tap();
    setSituation(s);
    setSaving(true);
    setSaveError('');
    try {
      const { data, error } = await supabase.rpc('start_placement_session');
      if (error || !data) throw error ?? new Error('Could not start placement session');
      const payload = data as unknown as PlacementSessionPayload;
      setSessionId(payload.session_id);
      setScenarioQuestions(payload.questions.filter((q) => q.stage !== 'reality'));
      setRealityQuestions(payload.questions.filter((q) => q.stage === 'reality'));
      setChoices({});
      setScenarioIdx(0);
      setRealityIdx(0);
      setStage('scenarios');
    } catch {
      setSaveError('Could not start your placement session. Retakes require active access.');
    } finally {
      setSaving(false);
    }
  };

   // Q4 handler
  const submitQ4Allocation = () => {
    const total = allocations.savings + allocations.family + allocations.wants + allocations.investing + allocations.debts;
    if (total !== 100) return;
    haptics.tap();
    setScenarioIdx((prev) => prev + 1);
  };

  // Answer standard scenario question (Part B)
 const answerScenario = (optIdx: number) => {
  haptics.tap();
  sounds.tap(); 
    const q = scenarioQuestions[scenarioIdx];
    if (!q || pickedOpt !== null || saving) return;
    haptics.tap();
    setPickedOpt(optIdx);
    setChoices((prev) => ({ ...prev, [q.key]: optIdx }));

    setTimeout(() => {
      setPickedOpt(null);
      if (scenarioIdx + 1 < scenarioQuestions.length) {
        setScenarioIdx((prev) => prev + 1);
      } else {
        setStage('reality');
        setRealityIdx(0);
      }
    }, 220);
  };

   // Answer reality question (Part C - Doubled points)
  const answerReality = async (optIdx: number) => {
    const q = realityQuestions[realityIdx];
    if (!q || pickedOpt !== null || saving) return;
    haptics.tap();
    setPickedOpt(optIdx);

    const nextChoices = { ...choices, [q.key]: optIdx };
    setChoices(nextChoices);

    setTimeout(async () => {
      setPickedOpt(null);
      if (realityIdx + 1 < realityQuestions.length) {
        setRealityIdx((prev) => prev + 1);
      } else {
        await finalizeDiagnostic(nextChoices);
      }
    }, 220);
  };

  // Submit to backend session scorer and initialize sim_profiles
  const finalizeDiagnostic = async (submittedChoices: Record<string, number>) => {
    if (!sessionId) {
      setSaveError('Your placement session expired. Please restart the diagnostic.');
      return;
    }
    setSaving(true);
    setSaveError('');

    try {
      const { data, error } = await supabase.rpc('submit_placement_session', {
        p_session_id: sessionId,
        p_choices: submittedChoices,
        p_allocations: allocations,
      });
      if (error) throw error;

      const res = data as unknown as {
        scores: Scores;
        raw_traits: Record<TraitKey, number>;
        has_debt_flag: boolean;
      };
      const charRes = computeCharacterResult(situation, res.raw_traits, res.has_debt_flag);
      setCharacterResult(charRes);
      setGroupScores(res.scores);
      setHadPrev(true);
      saveLocal({ scores: res.scores, ts: Date.now() });

      if (user) {
        const { error: setupError } = await supabase.rpc('initialize_simulator', {
          p_situation: charRes.situation.id,
          p_backstory: `${charRes.situation.title} • ${charRes.archetype.title}`,
        });
        if (setupError) throw setupError;
      }

        import('@/lib/streak').then((m) => m.touchStreak());
      localStorage.removeItem('finlit_diagnostic_stage');

      // Trigger celebration ribbons, vigorous deep vibrations & victory audio
      setShowCelebration(true);
      haptics.longScoreReveal();
      sounds.victory();

      setStage('done');
       } catch {
      setSaveError('Your result could not be saved to your profile. Retakes require full access.');
    } finally {
      setSaving(false);
    }
  };

  const r = roadmap(groupScores);
  const start = GROUPS[r.start];


  return (
    <Layout>
      <section className="container mx-auto px-4 py-12 max-w-2xl">
        {/* Loading Skeleton */}
        {(authLoading || (user && accessLoading)) && (
          <div className="text-center py-16 space-y-4">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-muted-foreground">Checking placement & access records…</p>
          </div>
        )}

        {saving && (
          <div className="text-center py-12">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">Building your financial profile & character…</p>
          </div>
        )}

        {saveError && (
          <div className="mb-6 p-4 rounded-xl border border-destructive/40 bg-destructive/10 text-destructive space-y-3">
            <p className="font-semibold text-sm">{saveError}</p>
            {sessionId && Object.keys(choices).length > 0 && (
              <Button onClick={() => finalizeDiagnostic(choices)} disabled={saving}>
                Try saving again
              </Button>
            )}
          </div>
        )}

        {/* 1. Guest Gate (Only when definitely not signed in and auth has finished loading) */}
        {!authLoading && !user && stage === 'intro' && (
          <div className="text-center py-6">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
              <Compass className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-extrabold text-foreground">Find your starting point</h1>
                      <p className="text-muted-foreground mt-3 max-w-md mx-auto">
              Create a free account to take your 17-question intake, map your money habits, and unlock your personalized skills profile.
            </p>

            <Button size="lg" className="w-full max-w-sm mt-6 rounded-full font-semibold" onClick={() => navigate('/login?next=/diagnostic')}>
              Create free account
            </Button>
            <div className="mt-4">
              <button className="text-sm text-primary underline" onClick={() => navigate('/login?next=/diagnostic&mode=signin')}>
                I already have an account
              </button>
            </div>
          </div>
        )}

        {/* 2. Returning Learner: ALREADY COMPLETED DIAGNOSTIC (Status & Roadmap Hub) */}
        {!authLoading && !accessLoading && user && stage === 'intro' && hadPrev && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            {/* Status Header */}
            <div className="text-center py-2">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-semibold mb-3">
                <CheckCircle2 className="w-4 h-4" /> Placement Active & Scored
              </div>
              <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Your Financial Profile</h1>
              <p className="text-muted-foreground text-sm mt-1.5 max-w-md mx-auto">
                Your intake diagnostic is already completed. Your roadmap and simulator starting parameters are active.
              </p>
            </div>

            {/* Access & Plan Status Card */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border/60">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${paid ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Access Status</div>
                    <div className="font-bold text-foreground text-base">
                      {paid ? 'K20 All-Access Membership' : 'Free Placement Tier'}
                    </div>
                  </div>
                </div>

                <div>
                  {paid ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <Calendar className="w-3.5 h-3.5" /> {daysRemaining} days remaining
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
                      Starter Lesson Free
                    </span>
                  )}
                </div>
              </div>

              {/* Placed Starting Point Recommendation */}
              <div className="pt-4">
                <div className="text-xs font-mono uppercase tracking-wider text-primary font-semibold mb-1">
                  Your Placement Starting Point
                </div>
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-muted/40 border border-border/70 mt-2">
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{start.icon}</span>
                    <div>
                      <div className="font-bold text-sm text-foreground">{start.name}</div>
                      <div className="text-xs text-muted-foreground">{start.mod}</div>
                    </div>
                  </div>
                  <Button size="sm" className="rounded-full px-4 text-xs font-semibold" onClick={() => navigate(`/modules/${start.slug}`)}>
                    Open Lesson <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Next Steps Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <Button size="lg" className="w-full rounded-2xl font-semibold gap-2 py-6 text-sm" onClick={() => navigate('/modules')}>
                <BookOpen className="w-4 h-4" /> Go to All Lessons
              </Button>
                          <Button 
  size="lg" 
  variant="outline" 
  className="w-full rounded-2xl font-semibold gap-2 py-6 text-sm" 
  onClick={() => navigate('/skills')}
>
  <Zap className="w-4 h-4 text-primary fill-primary/20" />
  <span>Launch Skills Profile</span>
  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 leading-none">
    Beta
  </span>
</Button>


            </div>

            {/* Retake Section */}
            <div className="pt-4 border-t border-border/60">
              {paid || isAdmin ? (
                <div className="flex items-center justify-between p-4 rounded-2xl bg-muted/30 border border-border/60">
                  <div>
                    <h4 className="font-semibold text-sm text-foreground">Want to recalibrate your placement?</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">With full access, you can retake the diagnostic anytime.</p>
                  </div>
                  <Button variant="ghost" size="sm" className="rounded-full text-xs font-semibold gap-1.5" onClick={startIntake}>
  <RefreshCw className="w-3.5 h-3.5" /> Retake Test
</Button>

                </div>
              ) : (
                <div className="flex flex-col mt-2">
                  <Paywall signedIn={!!user} title="Retake your placement test" note="Your starting path is already set. Unlock full access to retake the diagnostic test and unlock all 30+ lessons." onUnlocked={() => setPaid(true)} />
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* 3. First-Time Learner Intro Screen (Signed in, has NOT taken placement test yet) */}
        {!authLoading && !accessLoading && user && stage === 'intro' && !hadPrev && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center py-4">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-5">
              <Compass className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-extrabold text-foreground">Financial Intake & Placement</h1>
            <p className="text-muted-foreground mt-3 text-base">
              17 real-world Zambian questions. Shapes your curriculum and builds your character in the Protégé Simulator.
            </p>
            <div className="rounded-2xl border border-border bg-card p-6 mt-8 space-y-4 text-left text-sm">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <span>Takes about 3–4 minutes. There are no right or wrong answers—only real choices.</span>
              </div>
              <div className="flex items-start gap-3">
                <Wallet className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <span>Sets your starting cash, income, and life situation in the simulator.</span>
              </div>
              <div className="flex items-start gap-3">
                <Compass className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                <span>Maps your 6 financial traits and unlocks your first recommended free lesson.</span>
              </div>
            </div>
        <Button size="lg" className="w-full mt-8 rounded-full font-semibold" onClick={startIntake}>
  Begin Intake
</Button>
          </motion.div>
        )}
{stage === 'whatsapp' && (
  <WhatsAppBuddyStep onNext={() => setStage('age')} />
)}

        {/* 4. Age Screen */}
        {user && stage === 'age' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center py-6">
            <h1 className="text-2xl font-bold text-foreground">How old are you?</h1>
            <p className="text-muted-foreground mt-2 text-sm">Helps us tailor practical scenarios for people in your age group.</p>
            <form onSubmit={(e) => { e.preventDefault(); submitAge(); }}>
              <input 
                type="number" 
                inputMode="numeric" 
                min={5} 
                max={120} 
                autoFocus 
                value={age} 
                onChange={(e) => setAge(e.target.value)} 
                placeholder="24" 
                aria-label="Your age" 
                className="mt-6 w-36 mx-auto block text-center text-4xl font-extrabold rounded-2xl border-2 border-border bg-card p-4 focus:border-primary outline-none" 
              />
              {age && !ageOk && <p className="text-xs text-destructive mt-2">Please enter an age between 5 and 120.</p>}

              <div className="mt-6 max-w-xs mx-auto text-left">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-2 text-center">
                  Gender (Optional)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setGender(gender === 'female' ? '' : 'female')}
                    className={`py-2 px-3 text-sm rounded-xl font-medium border transition-colors ${
                      gender === 'female'
                        ? 'border-primary bg-primary/10 text-primary font-semibold'
                        : 'border-border bg-card text-muted-foreground hover:border-foreground/30'
                    }`}
                  >
                    Female
                  </button>
                  <button
                    type="button"
                    onClick={() => setGender(gender === 'male' ? '' : 'male')}
                    className={`py-2 px-3 text-sm rounded-xl font-medium border transition-colors ${
                      gender === 'male'
                        ? 'border-primary bg-primary/10 text-primary font-semibold'
                        : 'border-border bg-card text-muted-foreground hover:border-foreground/30'
                    }`}
                  >
                    Male
                  </button>
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full mt-8 rounded-full font-semibold" disabled={!ageOk}>
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </form>
          </motion.div>
        )}

        {/* 5. Part A: Life Situation */}
        {user && stage === 'situation' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="text-xs font-mono font-bold tracking-widest text-primary uppercase mb-2">
              Part A: Your Starting Baseline
            </div>
            <h2 className="text-2xl font-bold text-foreground mb-2">
              Which sounds most like your life right now?
            </h2>
            <p className="text-sm text-muted-foreground mb-6">
              This sets your starting cash, monthly income, and living obligations in the Protégé simulator.
            </p>

            <div className="space-y-3.5">
              {SITUATIONS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => chooseSituation(s)}
                  className="w-full text-left p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/60 hover:bg-muted/30 transition-all group"
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-bold text-foreground group-hover:text-primary transition-colors text-base">
                      {s.title}
                    </span>
                    <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-muted text-foreground">
                      Start: K{s.cash.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mb-3">{s.subtitle}</p>
                  <div className="flex gap-4 text-[11px] font-mono text-muted-foreground border-t border-border/50 pt-2">
                    <span>Income: ~K{s.income.toLocaleString()}/mo</span>
                    <span>Obligations: K{s.obligations.toLocaleString()}/mo</span>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* 6. Part B: Scenario Dilemmas (Q2 to Q14) */}
        {user && stage === 'scenarios' && scenarioQuestions[scenarioIdx] && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold tracking-widest text-primary uppercase">
                Part B: Scenarios • Question {scenarioIdx + 2} of 17
              </span>
              <span className="text-xs text-muted-foreground font-mono">
                {Math.round(((scenarioIdx + 2) / 17) * 100)}%
              </span>
            </div>
            <Progress value={((scenarioIdx + 2) / 17) * 100} className="h-2 mb-8" />

            {/* Special Question 4: 100% Allocation Splitter */}
            {scenarioQuestions[scenarioIdx].stage === 'allocation' ? (
              <div className="bg-card border border-border/80 rounded-2xl p-6 sm:p-7">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase mb-2">
                  <PieChart className="w-4 h-4" /> Allocation Challenge
                </div>
                <h3 className="text-xl font-bold text-foreground mb-1">
                  You earn an unexpected K5,000 bonus or profit.
                </h3>
                <p className="text-xs text-muted-foreground mb-5">
                  Pick a strategy below that reflects your instinct, or adjust the percentages:
                </p>

                {/* 1-Click Strategy Presets */}
                <div className="grid grid-cols-2 gap-2.5 mb-6">
                  {[
                    {
                      title: 'The Shield',
                      subtitle: 'Buffer & Debt relief',
                      alloc: { savings: 40, debts: 30, family: 15, investing: 10, wants: 5 }
                    },
                    {
                      title: 'The Builder',
                      subtitle: 'Business & Growth',
                      alloc: { investing: 45, savings: 25, debts: 15, family: 10, wants: 5 }
                    },
                    {
                      title: 'Family First',
                      subtitle: 'Supporting relatives',
                      alloc: { family: 40, savings: 25, debts: 20, investing: 10, wants: 5 }
                    },
                    {
                      title: 'Balanced',
                      subtitle: 'Even 20% split',
                      alloc: { savings: 20, debts: 20, family: 20, investing: 20, wants: 20 }
                    },
                  ].map((preset) => {
                    const isSelected = 
                      allocations.savings === preset.alloc.savings &&
                      allocations.debts === preset.alloc.debts &&
                      allocations.family === preset.alloc.family &&
                      allocations.investing === preset.alloc.investing &&
                      allocations.wants === preset.alloc.wants;

                    return (
                      <button
                        key={preset.title}
                        type="button"
                       onClick={() => {
  haptics.tap();
  setAllocations(preset.alloc);
}}
                        className={`text-left p-3 rounded-xl border transition-all ${
                          isSelected 
                            ? 'border-primary bg-primary/10 shadow-sm ring-1 ring-primary' 
                            : 'border-border/70 hover:border-border hover:bg-muted/40'
                        }`}
                      >
                        <div className="font-bold text-sm text-foreground">{preset.title}</div>
                        <div className="text-[11px] text-muted-foreground">{preset.subtitle}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Live Split Breakdown */}
                <div className="space-y-3 mb-6 bg-muted/20 p-4 rounded-xl border border-border/50">
                  {[
                    { key: 'savings', label: 'Savings & Safety Buffer', value: allocations.savings },
                    { key: 'debts', label: 'Paying Debts & Bills', value: allocations.debts },
                    { key: 'investing', label: 'Business & Investing', value: allocations.investing },
                    { key: 'family', label: 'Family & Relatives', value: allocations.family },
                    { key: 'wants', label: 'Personal Wants / Lifestyle', value: allocations.wants },
                  ].map((b) => (
                    <div key={b.key} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-foreground">{b.label}</span>
                        <span className="font-semibold text-primary">{b.value}% (K{(5000 * b.value / 100).toLocaleString()})</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={b.value}
                        onChange={(e) => setAllocations({ ...allocations, [b.key]: parseInt(e.target.value, 10) })}
                        className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                      />
                    </div>
                  ))}
                </div>

                {(() => {
                  const total = allocations.savings + allocations.family + allocations.wants + allocations.investing + allocations.debts;
                  return (
                    <div className="pt-2 flex items-center justify-between">
                      <span className={`text-xs font-semibold ${total === 100 ? 'text-green-600 dark:text-green-400' : 'text-destructive'}`}>
                        Total: {total}% {total !== 100 && `(${100 - total}% remaining)`}
                      </span>
                      <Button onClick={submitQ4Allocation} disabled={total !== 100} className="rounded-full font-semibold px-6">
                        Confirm Split <ArrowRight className="w-4 h-4 ml-1.5" />
                      </Button>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div>
                <motion.h3 
                  key={scenarioIdx} 
                  initial={{ opacity: 0, x: 14 }} 
                  animate={{ opacity: 1, x: 0 }} 
                  className="text-xl font-bold text-foreground mb-6 leading-snug"
                >
                  {scenarioQuestions[scenarioIdx].prompt}
                </motion.h3>

                <div className="space-y-3">
                  {scenarioQuestions[scenarioIdx].options.map((optText, i) => (
                    <button
                      key={i}
                      onClick={() => answerScenario(i)}
                      className={`w-full text-left p-4 sm:p-5 rounded-2xl border-2 transition-all ${
                        pickedOpt === i 
                          ? 'border-primary bg-primary/10 font-medium' 
                          : 'border-border/80 bg-card hover:border-primary/50 text-foreground'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-bold mt-0.5 shrink-0 ${
                          pickedOpt === i ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/30'
                        }`}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        <span className="text-sm sm:text-base leading-snug">{optText}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 7. Part C: Reality Check (Fast Yes/No, Doubled) */}
        {user && stage === 'reality' && realityQuestions[realityIdx] && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold tracking-widest text-amber-600 uppercase">
                Part C: Reality Check • Question {realityIdx + 15} of 17
              </span>
              <span className="text-xs text-muted-foreground font-mono">Points count ×2</span>
            </div>
            <Progress value={((realityIdx + 15) / 17) * 100} className="h-2 mb-8" />

            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs font-medium mb-6">
              Answer honestly based on what you actually did over the last 30 days.
            </div>

            <motion.h3 
              key={realityIdx} 
              initial={{ opacity: 0, x: 14 }} 
              animate={{ opacity: 1, x: 0 }} 
              className="text-xl font-bold text-foreground mb-6 leading-snug"
            >
              {realityQuestions[realityIdx].prompt}
            </motion.h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {realityQuestions[realityIdx].options.map((optText, i) => (
                <button
                  key={i}
                  onClick={() => answerReality(i)}
                  className={`p-5 rounded-2xl border-2 text-left transition-all ${
                    pickedOpt === i 
                      ? 'border-primary bg-primary/10 font-semibold' 
                      : 'border-border/80 bg-card hover:border-primary/50 text-foreground'
                  }`}
                >
                  <span className="text-base font-bold block mb-1">
                    {optText.startsWith('Yes') ? 'Yes' : 'No'}
                  </span>
                  <span className="text-xs text-muted-foreground">{optText}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {/* Placement Celebration Ribbons */}
        <CelebrationRibbons
          active={showCelebration}
          title="PLACEMENT COMPLETE · ROADMAP UNLOCKED"
          subtitle="FINLIT DIAGNOSTIC · YOUR TAILORED JOURNEY BEGINS NOW"
          onComplete={() => setShowCelebration(false)}
        />

        {/* 8. Done / Results Dashboard */}
                {stage === 'done' && characterResult && (
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            
            {/* 1. ABOVE THE FOLD: Tailored Free Starter Lesson Launchpad */}
            <div className="rounded-3xl border-2 border-primary/30 bg-card/90 backdrop-blur-md p-6 sm:p-7 shadow-lg shadow-primary/10 relative overflow-hidden">
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                  🎉 Placement Scored · Tailored Path Unlocked
                </span>
              </div>

              <span className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider block mb-1">
                Curriculum Recommendation
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight mb-2">
                Phase {start.n} · {start.name}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mb-5 leading-relaxed">
                Based on your diagnostic score, this is where you have the highest immediate room to grow.
              </p>

              {/* Free Starter Callout Box */}
              <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 mb-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="text-3xl shrink-0">{start.icon}</span>
                  <div className="min-w-0">
                    <div className="font-bold text-sm sm:text-base text-foreground truncate">{start.mod}</div>
                    <div className="text-xs text-primary font-semibold flex items-center gap-1.5 mt-0.5">
                      <span className="inline-block w-2 h-2 rounded-full bg-primary animate-pulse" />
                      <span>Your First Lesson is Free — No payment required</span>
                    </div>
                  </div>
                </div>
              </div>

              <Button
                size="lg"
                className="w-full rounded-2xl h-14 font-bold text-base bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/25 flex items-center justify-center gap-2 active:scale-[0.98] transition-all"
                onClick={() => {
                  haptics.tap();
                  navigate(`/modules/${start.slug}`);
                }}
              >
                <span>Start Free Lesson Now</span>
                <ArrowRight className="w-5 h-5" />
              </Button>
            </div>

            {/* 2. Archetype Card */}
            <div className="rounded-3xl bg-gradient-to-br from-primary to-green-800 text-primary-foreground p-7 shadow-xl">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs uppercase tracking-widest font-mono opacity-80">
                  Your Financial Archetype
                </span>
                <span className="text-3xl">{characterResult.archetype.avatar}</span>
              </div>
              <h2 className="text-3xl font-extrabold">{characterResult.archetype.title}</h2>
              <p className="text-sm font-medium opacity-90 mt-1 italic">
                "{characterResult.archetype.tagline}"
              </p>
              <div className="mt-4 pt-4 border-t border-primary-foreground/20 text-xs opacity-95 leading-relaxed">
                <span className="font-bold">Core Learning Focus:</span> {characterResult.archetype.focus}
              </div>
            </div>

                     {/* 3. 6 Trait Analysis */}
            <div className="rounded-3xl border border-border/80 bg-card p-6 space-y-4">
              <h3 className="text-base font-bold text-foreground">6-Trait Financial Profile</h3>
              <div className="space-y-3">
                {(Object.entries(characterResult.normalizedTraits) as [TraitKey, number][]).map(([trait, score]) => {
                  const pct = Math.min(100, Math.max(0, score * 10));
                  return (
                    <div key={trait}>
                      <div className="flex justify-between text-xs font-semibold mb-1">
                        <span>{TRAIT_DEFS[trait].name}</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary transition-all duration-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. Real-World Skills Profile */}
            <div className="rounded-3xl border border-border/80 bg-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-wide">
                  Real-World Skills Profile
                </span>
                <span className="text-2xl">{characterResult.archetype.avatar}</span>
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground">{characterResult.situation.title}</h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {characterResult.situation.subtitle}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-border/60 text-xs">
                <span className="text-muted-foreground">Cash Baseline:</span>
                <span className="font-mono font-bold text-foreground">
                  K{characterResult.startingCash.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <Button
                variant="outline"
                className="w-full rounded-2xl h-12 font-semibold text-xs border-border/70"
                onClick={() => navigate('/modules')}
              >
                <BookOpen className="w-4 h-4 mr-2" />
                <span>View All Lessons</span>
              </Button>
              <Button
                variant="outline"
                className="w-full rounded-2xl h-12 font-semibold text-xs border-border/70 gap-2"
                onClick={() => navigate('/skills')}
              >
                <Zap className="w-4 h-4 text-primary fill-primary/20" />
                <span>Skills Lab</span>
                <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 leading-none">
                  Beta
                </span>
              </Button>
            </div>

          </motion.div>
        )}
      </section>
    </Layout>
  );
};

export default Diagnostic;
