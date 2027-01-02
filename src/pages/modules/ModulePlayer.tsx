import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, WifiOff } from 'lucide-react';
import { StreakCelebrationScreen } from '@/components/learning/StreakCelebrationModal';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { touchStreak } from '@/lib/streak';
import Paywall from '@/components/learning/Paywall';
import { getAccess } from '@/lib/access';
import { FinStudyBuddy } from '@/components/study/FinStudyBuddy';
import { FinAskBar } from '@/components/study/FinAskBar';
import { FinFirstLessonGuide } from '@/components/study/FinFirstLessonGuide';
import { GraduationCap } from 'lucide-react';
import { freeSlug } from '@/lib/placement';
import { CertificateDialog } from '@/components/certificates/CertificateDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Award, Download, CheckCircle2, ArrowRight } from 'lucide-react';
import { syncOrQueueProgress, useNetworkStatus } from '@/lib/offline-sync';
import { LearningModule, loadModuleHtml, prepareModuleHtml, progressKey, shareSessionWithSimulator, summarize } from '@/lib/modules';
import { getLesson1Dilemma } from '@/lib/simulator-dilemmas';
import { ProtegeDialogueStage } from '@/lib/ProtegeDialogueStage';
import { PersonalMirrorHotSeat } from '@/lib/PersonalMirrorHotSeat';
import { AlignmentScorecard } from '@/lib/AlignmentScorecard';
import { Button } from '@/components/ui/button';
import rawScenarios from '@/data/module-scenarios.json';

// Helper to resolve scenario for the active module & user's placement situation
function resolveModuleScenario(slug: string, situation: string = 'employee', defaultName: string = 'Protégé') {
  const match = (rawScenarios as any[]).find((m) => m.moduleSlug === slug);
  if (!match) {
    // Graceful fallback to default dilemma if module is not in this batch yet
    return getLesson1Dilemma(situation as any, 'spender', defaultName);
  }
  const validSituation = match.hotSeatStage?.bySituation?.[situation]
    ? situation
    : (match.hotSeatStage?.bySituation?.employee ? 'employee' : Object.keys(match.hotSeatStage?.bySituation || {})[0]);

  const sitData = match.hotSeatStage?.bySituation?.[validSituation];

  return {
    protegeName: match.protegeStage?.protegeName || defaultName,
    beats: (match.protegeStage?.beats || []).map((b: any) => ({
      beatNumber: b.beatIndex,
      prompt: b.prompt,
      choices: (b.choices || []).map((c: any) => ({
        id: c.id,
        tag: 'Mentorship Decision',
        tone: 'disciplined' as const,
        text: c.label,
        reaction: c.reflection,
        score: c.mentorScore ?? 80,
        telemetry: {
          stressDelta: -15,
          trustDelta: 20,
        },
      })),
    })),
    hotSeat: {
      situationId: validSituation,
      situationTitle: validSituation ? validSituation.charAt(0).toUpperCase() + validSituation.slice(1) : 'Personal',
      windfallAmount: 0,
      incomingAlert: sitData?.scenario || '',
      socialPressure: '',
      choices: (sitData?.options || []).map((opt: any) => ({
        id: opt.id,
        label: opt.label,
        actionSummary: opt.label,
        alignmentScore: opt.alignmentScore ?? 75,
        hypocrisyScore: 100 - (opt.alignmentScore ?? 75),
        feedback: opt.reflection,
        verdict: opt.behaviorVerdict || 'Decision Made',
      })),
    },
  };
}

const ModulePlayer = () => {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin, isFacilitator, isLoading } = useAuth();
  const { isOnline, pendingCount } = useNetworkStatus();
  const [src, setSrc] = useState<string | null>(null);
  const [certOpen, setCertOpen] = useState(false);
  const [certName, setCertName] = useState('');
  const [certScore, setCertScore] = useState<number | undefined>(undefined);
  const [existingCredentialId, setExistingCredentialId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [nextModule, setNextModule] = useState<{ slug: string; title: string } | null>(null);
  const [error, setError] = useState('');
  const userRef = useRef(user);
  userRef.current = user;
  const userId = user?.id ?? null;
  const loadedKey = useRef('');
  const [locked, setLocked] = useState(false);
  const [finOpen, setFinOpen] = useState(false);
const [initialPrompt, setInitialPrompt] = useState<string | undefined>(undefined);
const [initialDraft, setInitialDraft] = useState<string | undefined>(undefined);

const handleLaunchFin = (prompt?: string) => {
  setInitialDraft(undefined);
  if (prompt) setInitialPrompt(prompt);
  setFinOpen(true);
};

const handleOpenFinDraft = (draft?: string) => {
  setInitialPrompt(undefined);
  setInitialDraft(draft);
  setFinOpen(true);
};



  // Simulation flow: 'reading' | 'protege' | 'hotseat' | 'debrief'
 const [simulationStep, setSimulationStep] = useState<'reading' | 'protege' | 'hotseat' | 'streak' | 'debrief'>('reading');
  const [userSituation, setUserSituation] = useState<string>('employee');
  const [protegeCharacterName, setProtegeCharacterName] = useState<string>('Protégé');
  const [dilemmaData, setDilemmaData] = useState(() => resolveModuleScenario(slug, 'employee', 'Protégé'));
  const [mentorshipResult, setMentorshipResult] = useState<{ totalScore: number; protectedKwacha: number; habitName?: string } | null>(null);
  const [personalResult, setPersonalResult] = useState<{ alignmentScore: number; verdict: string } | null>(null);

  // Sync situation & Protégé character name from simulator profile
  useEffect(() => {
  setSimulationStep('reading');
  setMentorshipResult(null);
  setPersonalResult(null);
  setSrc(null);
  setExistingCredentialId(undefined);

  window.scrollTo({ top: 0, behavior: 'instant' });
}, [slug]);

  useEffect(() => {
    let situation = 'employee';
    let charName = 'Protégé';

    if (user) {
      supabase
        .from('sim_profiles')
        .select('initial_situation, character_name')
        .eq('id', user.id)
        .maybeSingle()
        .then(({ data: prof }) => {
          if (prof?.initial_situation) situation = prof.initial_situation;
          if (prof?.character_name) charName = prof.character_name;
          setUserSituation(situation);
          setProtegeCharacterName(charName);
          setDilemmaData(resolveModuleScenario(slug, situation, charName));
        });
    } else {
      setDilemmaData(resolveModuleScenario(slug, 'employee', 'Protégé'));
    }
  }, [slug, user]);
  // Preload certificate template as soon as the learner hits streak or debrief
  useEffect(() => {
    if (simulationStep === 'streak' || simulationStep === 'debrief') {
      const clean = slug.startsWith('module-') ? slug : `module-${slug}`;
      const img = new Image();
      img.src = `/certificates/templates/${clean}.png`;
    }
  }, [simulationStep, slug]);

  // Load module, restore saved progress, build the page
  useEffect(() => {
    if (isLoading) return;
    const key = `${slug}:${userId ?? 'guest'}:${isAdmin || isFacilitator ? 'full' : 'std'}`;
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    (async () => {
      setError('');
      setLocked(false);

const { data: allMods } = await supabase
  .from('learning_modules')
  .select('slug, title')
  .eq('is_published', true)
  .order('sort_order');
if (allMods) {
  const currentIndex = allMods.findIndex((item) => item.slug === slug);
  if (currentIndex >= 0 && currentIndex < allMods.length - 1) {
    setNextModule(allMods[currentIndex + 1]);
  } else {
    setNextModule(null);
  }
}

      
      const { data: m } = await supabase.from('learning_modules').select('*').eq('slug', slug).maybeSingle();
      if (!m) { setError('This lesson could not be found.'); return; }
      setTitle((m as LearningModule).title);

      const acc = await getAccess(user?.id ?? null);
      if (!isAdmin && !isFacilitator && !acc.paid && (!acc.scores || slug !== freeSlug(acc.scores))) { 
        setLocked(true); 
        return; 
      }

      if (user) {
        await shareSessionWithSimulator();
               const { data: p } = await supabase
          .from('module_progress')
          .select('progress, credential_id')
          .eq('user_id', user.id)
          .eq('module_slug', slug)
          .maybeSingle();
        if (p?.credential_id) setExistingCredentialId(p.credential_id);
        if (p?.progress && Object.keys(p.progress as object).length) {
          localStorage.setItem(progressKey(slug), JSON.stringify(p.progress));
        }

      }
           try {
        const html = prepareModuleHtml(await loadModuleHtml(m as LearningModule), slug, user, m as LearningModule);
        sessionStorage.setItem(`finlit-module-html:${slug}`, html);
        setSrc(`/module-host.html?slug=${encodeURIComponent(slug)}&v=${Date.now()}`);
      } catch (e: any) {
        setError(e.message || 'Could not load this lesson.');
      }
    })();
  }, [slug, userId, isAdmin, isFacilitator, isLoading]);

  // Handle messages from the lesson bridge
  useEffect(() => {
    const onMsg = async (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const d = e.data || {};
      if (d.source !== 'finlit-module' || d.slug !== slug) return;
      
      const u = userRef.current;

      if (d.type === 'progress' && u) {
        const s = summarize(d.progress, d.sections || []);
        await syncOrQueueProgress(u.id, slug, d.progress, s);
            } else if (d.type === 'certificate' && u) {
        await supabase.from('module_events').insert({
          user_id: u.id,
          module_slug: slug,
          kind: 'certificate',
          payload: { name: d.name, score: d.score },
        });
      } else if (d.type === 'enter-protege') {
        if (u) touchStreak().catch(() => {});
        setSimulationStep('protege');
      } else if (d.type === 'practice' && u) {
        if (d.status === 'practice-complete') {
          touchStreak().catch(() => {});
          // Trigger Protégé simulator dilemma
          setSimulationStep('protege');
        }
        await supabase.from('module_events').insert({
          user_id: u.id,
          module_slug: slug,
          kind: 'practice',
          payload: { status: d.status }
        });
      } else if (d.type === 'event' && typeof d.kind === 'string' && u) {
        await supabase.from('module_events').insert({
          user_id: u.id,
          module_slug: slug,
          kind: d.kind.slice(0, 60),
          payload: d.payload || {}
        });
      }

      if (d.type === 'home') {
        navigate('/modules');
      } else if (d.type === 'open' && d.slug) {
        navigate(`/modules/${String(d.slug).replace(/-full$/, '')}`);
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [slug, navigate]);

  const stages = [
    { id: 'reading', num: '1', label: 'Core Lesson' },
    { id: 'protege', num: '2', label: 'Mentor Protégé' },
    { id: 'hotseat', num: '3', label: 'Your Hot-Seat' },
  ] as const;

  const activeStageId = simulationStep === 'debrief' ? 'hotseat' : simulationStep;

  return (
     <div className="fixed inset-0 flex flex-col bg-background font-apple">
      {/* Apple + Adobe Liquid Glass Ask Fin Bar */}
          <FinAskBar
        lessonTitle={title}
        onOpen={(draft) => handleOpenFinDraft(draft)}
      />

      {/* Apple-Themed Pill Top Bar */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-6 h-14 liquid-glass border-x-0 border-t-0 shrink-0 z-20">

        <Link
          to="/modules"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-full hover:bg-muted/70"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Lessons</span>
        </Link>

        {/* Apple Segmented Capsule Pill */}
        <div className="flex items-center p-1 rounded-full bg-muted/60 dark:bg-card/80 border border-border/50 backdrop-blur-md shadow-inner">
          {stages.map((stage) => {
            const isActive = activeStageId === stage.id;
            return (
              <div
                key={stage.id}
                className={`relative flex items-center gap-1.5 px-3 sm:px-3.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="finlitStagePill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-primary shadow-sm shadow-primary/25"
                  />
                )}
                <span
                  className={`relative z-10 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                    isActive
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-background/80 text-muted-foreground'
                  }`}
                >
                  {stage.num}
                </span>
                <span className="relative z-10 hidden sm:inline">{stage.label}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
      
          {simulationStep === 'reading' && !locked && (
            <Button
              variant="default"
              size="sm"
              onClick={() => setSimulationStep('protege')}
              className="text-xs rounded-full h-8 px-4 bg-primary text-primary-foreground hover:bg-primary/90 font-medium shadow-xs transition-all hover:shadow-sm"
            >
              Mentor Protégé →
            </Button>
          )}

          {!isOnline ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
              <WifiOff className="w-3 h-3" /> Offline
            </span>
          ) : pendingCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
              Online!
            </span>
          ) : null}
        </div>
      </div>


      

      {/* Main Stage Viewport with Smooth Transitions */}
      {locked ? (
        <Paywall signedIn={!!user} onUnlocked={() => { loadedKey.current = ''; setLocked(false); window.location.reload(); }} />
      ) : error ? (
        <div className="p-8 text-center text-muted-foreground">{error}</div>
      ) : simulationStep === 'reading' ? (
        src ? (
          <iframe key={src} src={src} title={title} className="flex-1 w-full border-0" allow="fullscreen; clipboard-write" />
        ) : (
          <div className="p-8 text-center text-muted-foreground">Loading lesson…</div>
        )
      ) : (
        <AnimatePresence mode="wait">
          {simulationStep === 'protege' && (
            <motion.div
              key="protege"
              initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
    exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    className="flex-1 overflow-y-auto px-4 py-6 sm:p-8 flex justify-center"
  >
              <ProtegeDialogueStage
                protegeName={dilemmaData.protegeName}
                beats={dilemmaData.beats}
                onComplete={(stats) => {
                  setMentorshipResult(stats);
                  setSimulationStep('hotseat');
                }}
              />
            </motion.div>
          )}

          {simulationStep === 'hotseat' && (
            <motion.div
              key="hotseat"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 overflow-y-auto px-4 py-6 sm:p-8 flex justify-center stage-backdrop-hotseat"
            >


              <PersonalMirrorHotSeat
                hotSeat={dilemmaData.hotSeat}
             onDecision={async (result) => {
  setPersonalResult(result);
  setSimulationStep('streak'); // Streak SVG is shown first!

  if (userRef.current?.id) {
    const uId = userRef.current.id;
    const choice = dilemmaData.hotSeat.choices.find((c) => c.id === result.choiceId);
    const chosenIdx = dilemmaData.hotSeat.choices.findIndex((c) => c.id === result.choiceId);

    try {
          const normalizedSlug = slug.startsWith('module-') ? slug : `module-${slug}`;
      const { error: decisionError } = await supabase.from('sim_personal_decisions').insert({
        profile_id: uId,
        event_title: normalizedSlug,
        scenario: dilemmaData.hotSeat.incomingAlert,
        options: dilemmaData.hotSeat.choices.map((c) => c.label),
        chosen_index: Math.max(0, chosenIdx),
        wise_index: 0,
        was_wise: result.alignmentScore >= 70,
        reflection: choice?.feedback || '',
      });
      if (decisionError) {
        console.warn('Could not save Hot-Seat decision:', decisionError);
      }

      const cleanLessonId = slug.replace(/^module-/, '');
      await supabase.rpc('story_fire_lesson' as never, {
        p_lesson: cleanLessonId,
      } as never);

      // CRITICAL: Record verified completion in module_progress so tracking advances!
           // Record verified completion with #s0 so subsequent visits open at the start
       const combinedScore = Math.min(
        100,
        Math.max(0, Math.round(((mentorshipResult?.totalScore ?? result.alignmentScore) + result.alignmentScore) / 2))
      );
      await syncOrQueueProgress(uId, slug, { complete: true, lastSection: '#s0' }, {
        sections_done: 5,
        sections_total: 5,
        quiz_correct: combinedScore,
        quiz_total: 100,
        complete: true,
      });

      } catch (err) {
      console.warn('Lesson completion sync error:', err);
    }
  }
}}


              />




              
            </motion.div>
          )}



          {/* STEP 1: Streak Celebration Screen (Shown First) */}
          {simulationStep === 'streak' && (
            <motion.div
              key="streak"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.28 }}
              className="flex-1 overflow-y-auto px-4 py-6 sm:p-8 flex items-center justify-center stage-backdrop-debrief"
            >
              <StreakCelebrationScreen onContinue={() => setSimulationStep('debrief')} />
            </motion.div>
          )}

          {/* STEP 2: Alignment Scorecard (Overall Score & Certificates) */}
          {simulationStep === 'debrief' && (
            <motion.div
              key="debrief"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex-1 overflow-y-auto px-4 py-6 sm:p-8 flex justify-center stage-backdrop-debrief"
            >
              <AlignmentScorecard
                protegeName={dilemmaData.protegeName}
                score={Math.min(100, Math.max(0, Math.round(((mentorshipResult?.totalScore ?? 80) + (personalResult?.alignmentScore ?? 75)) / 2)))}
                nextModule={nextModule}
                              onEnterSimulator={() => {
                  navigate('/skills');
                }}
                               onClaimCertificate={async (score: number) => {
                  setCertScore(score);
                  let displayName = (user?.user_metadata?.full_name || '').trim();
                  if (user) {
                    const { data: profile } = await supabase
                      .from('profiles')
                      .select('full_name')
                      .eq('user_id', user.id)
                      .maybeSingle();
                    if (profile?.full_name?.trim()) {
                      displayName = profile.full_name.trim();
                    }
                  }
                  setCertName(displayName || user?.email?.split('@')[0] || 'FinLit Scholar');
                  setCertOpen(true);
                }}




                onContinueNextLesson={() => {
                  if (nextModule) {
                    setSimulationStep('reading');
                    setMentorshipResult(null);
                    setPersonalResult(null);
                    setSrc(null);
                    navigate(`/modules/${nextModule.slug}`);
                  } else {
                    navigate('/modules');
                  }
                }}
                onReturnToLessons={() => navigate('/modules')}
                               onAskFin={(prompt) => handleLaunchFin(prompt)}
 
              />
            </motion.div>
          )}


          
        </AnimatePresence>
      )}

      {/* Unified In-Place Certificate Modal */}
<CertificateDialog
  open={certOpen}
  onOpenChange={setCertOpen}
  slug={slug}
  learnerName={certName}
    score={certScore ?? (mentorshipResult && personalResult ? Math.round((mentorshipResult.totalScore + personalResult.alignmentScore) / 2) : undefined)}
  onContinue={() => {
    setCertOpen(false);
    navigate('/modules');
  }}
    existingCredentialId={existingCredentialId}
/>

 {/* First-Lesson Interactive Tour Card */}
<FinFirstLessonGuide
  moduleTitle={title || 'this lesson'}
  onAskFin={(prompt) => handleLaunchFin(prompt)}
/>

<FinStudyBuddy
  currentModuleSlug={slug}
  currentModuleName={title}
  initialPrompt={initialPrompt}
  initialDraft={initialDraft}
  isOpen={finOpen}
  onClose={() => {
    setFinOpen(false);
    setInitialPrompt(undefined);
    setInitialDraft(undefined);
  }}
/>

    </div>
  );
};

export default ModulePlayer;
