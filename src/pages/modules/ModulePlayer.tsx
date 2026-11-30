import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, WifiOff } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { touchStreak } from '@/lib/streak';
import Paywall from '@/components/learning/Paywall';
import { getAccess } from '@/lib/access';
import { freeSlug } from '@/lib/placement';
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
  const { user, isAdmin, isLoading } = useAuth();
  const { isOnline, pendingCount } = useNetworkStatus();
  const [src, setSrc] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const userRef = useRef(user);
  userRef.current = user;
  const userId = user?.id ?? null;
  const loadedKey = useRef('');
  const [locked, setLocked] = useState(false);

  // Simulation flow: 'reading' | 'protege' | 'hotseat' | 'debrief'
  const [simulationStep, setSimulationStep] = useState<'reading' | 'protege' | 'hotseat' | 'debrief'>('reading');
  const [userSituation, setUserSituation] = useState<string>('employee');
  const [protegeCharacterName, setProtegeCharacterName] = useState<string>('Protégé');
  const [dilemmaData, setDilemmaData] = useState(() => resolveModuleScenario(slug, 'employee', 'Protégé'));
  const [mentorshipResult, setMentorshipResult] = useState<{ totalScore: number; protectedKwacha: number; habitName?: string } | null>(null);
  const [personalResult, setPersonalResult] = useState<{ alignmentScore: number; verdict: string } | null>(null);
  const [certOpen, setCertOpen] = useState(false);
  const [certName, setCertName] = useState('');

  // Sync situation & Protégé character name from simulator profile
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

  // Load module, restore saved progress, build the page
  useEffect(() => {
    if (isLoading) return;
    const key = `${slug}:${userId ?? 'guest'}:${isAdmin ? 'admin' : 'std'}`;
    if (loadedKey.current === key) return;
    loadedKey.current = key;
    (async () => {
      setError('');
      setLocked(false);
      const { data: m } = await supabase.from('learning_modules').select('*').eq('slug', slug).maybeSingle();
      if (!m) { setError('This lesson could not be found.'); return; }
      setTitle((m as LearningModule).title);

      const acc = await getAccess(user?.id ?? null);
      if (!isAdmin && !acc.paid && (!acc.scores || slug !== freeSlug(acc.scores))) { 
        setLocked(true); 
        return; 
      }

      if (user) {
        await shareSessionWithSimulator();
        const { data: p } = await supabase.from('module_progress').select('progress').eq('user_id', user.id).eq('module_slug', slug).maybeSingle();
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
  }, [slug, userId, isAdmin, isLoading]);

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
        const { data: claimed } = await supabase.rpc('claim_module_certificate' as never, {
          p_slug: slug,
          p_name: d.name || null,
        } as never);
        if ((claimed as { ok?: boolean } | null)?.ok) {
          await supabase.from('module_events').insert({
            user_id: u.id,
            module_slug: slug,
            kind: 'certificate',
            payload: { name: d.name, score: d.score }
          });
        }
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
      {/* Apple Frosted Glass 3-Stage Segmented Header */}
      <div className="flex items-center justify-between gap-2 px-3 sm:px-6 h-14 border-b border-border/70 bg-card/85 backdrop-blur-xl shrink-0 z-20">
        <Link
          to="/modules"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5 rounded-full hover:bg-secondary/70"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Lessons</span>
        </Link>

        <div className="flex items-center p-1 rounded-full bg-secondary/75 border border-border/70">
          {stages.map((stage) => {
            const isActive = activeStageId === stage.id;
            const isHotSeat = stage.id === 'hotseat';
            return (
              <div
                key={stage.id}
                className={`relative flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                  isActive
                    ? isHotSeat
                      ? 'text-copper-foreground'
                      : 'text-forest-foreground'
                    : 'text-muted-foreground'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="finlitStagePill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className={`absolute inset-0 rounded-full shadow-sm ${
                      isHotSeat ? 'bg-copper' : 'bg-forest'
                    }`}
                  />
                )}
                <span className="relative z-10">{stage.num}</span>
                <span className="relative z-10 hidden sm:inline">{stage.label}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {simulationStep === 'reading' && !locked && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSimulationStep('protege')}
              className="text-xs rounded-full h-8 px-3.5 bg-emeraldSoft text-emeraldSoft-ink border-emeraldSoft-border hover:bg-emeraldSoft/80 font-semibold"
            >
              Mentor Protégé →
            </Button>
          )}

          {!isOnline ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-copper-soft text-copper border border-copper-border">
              <WifiOff className="w-3 h-3" /> Offline
            </span>
          ) : pendingCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emeraldSoft text-emeraldSoft-ink border border-emeraldSoft-border">
              Syncing…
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
  setSimulationStep('debrief');

  if (userRef.current?.id) {
    const uId = userRef.current.id;
    const choice = dilemmaData.hotSeat.choices.find((c) => c.id === result.choiceId);
    const chosenIdx = dilemmaData.hotSeat.choices.findIndex((c) => c.id === result.choiceId);

    try {
      await supabase.from('sim_personal_decisions').insert({
        profile_id: uId,
        event_title: slug,
        scenario: dilemmaData.hotSeat.incomingAlert,
        options: dilemmaData.hotSeat.choices.map((c) => c.label),
        chosen_index: Math.max(0, chosenIdx),
        wise_index: 0,
        was_wise: result.alignmentScore >= 70,
        reflection: choice?.feedback || '',
      });

      const cleanLessonId = slug.replace(/^module-/, '');
      await supabase.rpc('story_fire_lesson' as never, {
        p_lesson_id: cleanLessonId,
      } as never);
    } catch {
      // Silently continue if telemetry fails
    }
  }
}}


              />




              
            </motion.div>
          )}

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
                mentorshipScore={mentorshipResult?.totalScore ?? 80}
                personalScore={personalResult?.alignmentScore ?? 75}
                protectedKwacha={mentorshipResult?.protectedKwacha ?? 600}
                verdict={personalResult?.verdict ?? 'Balanced Discipline'}
                onEnterSimulator={() => {
                  window.location.href = '/sim/index.html';
                }}
                onClaimCertificate={async () => {
                  if (user) {
                    const displayName = user.user_metadata?.full_name || user.email?.split('@')[0] || 'FinLit Scholar';
                    setCertName(displayName);
                    await supabase.rpc('claim_module_certificate' as never, {
                      p_slug: slug,
                      p_name: displayName,
                    } as never);
                    setCertOpen(true);
                  }
                }}
                onReturnToLessons={() => navigate('/modules')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      )}

        {/* In-Place Certificate Modal */}
<Dialog open={certOpen} onOpenChange={setCertOpen}>
  <DialogContent className="max-w-md bg-card border-border rounded-3xl p-6 text-center space-y-4">
    <div className="w-16 h-16 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
      <Award className="w-8 h-8" />
    </div>

    <div>
      <DialogTitle className="text-xl font-bold">Certificate of Completion</DialogTitle>
      <DialogDescription className="text-xs text-muted-foreground mt-1">
        Verified financial competency for {slug.replace(/^module-/, 'Module ').toUpperCase()}
      </DialogDescription>
    </div>

    {/* Certificate Card Preview */}
    <div className="border border-border/80 bg-background/50 rounded-2xl p-5 text-center space-y-2">
      <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Awarded To</p>
      <p className="text-lg font-bold text-foreground">{certName}</p>
      <div className="flex items-center justify-center gap-1.5 text-xs text-primary font-medium pt-1">
        <CheckCircle2 className="w-4 h-4" />
        <span>Mentorship &amp; Hot-Seat Completed</span>
      </div>
      <p className="text-[11px] text-muted-foreground">
        Date: {new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
      </p>
    </div>

    <div className="space-y-2 pt-2">
      <Button
        onClick={() => window.print()}
        className="w-full rounded-full gap-2 font-medium"
      >
        <Download className="w-4 h-4" />
        <span>Download / Print Certificate</span>
      </Button>

      <Button
        variant="outline"
        onClick={() => {
          setCertOpen(false);
          navigate('/modules');
        }}
        className="w-full rounded-full gap-2"
      >
        <span>Continue to Lessons</span>
        <ArrowRight className="w-4 h-4" />
      </Button>
    </div>
  </DialogContent>
</Dialog>
  
    </div>
  );

  
};

export default ModulePlayer;
