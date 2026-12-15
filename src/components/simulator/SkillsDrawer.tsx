import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Lock, Play, Flame, ExternalLink, CheckCircle2, Zap, ChevronRight } from 'lucide-react';
import { Sparkles, Lock, Play, Flame, ExternalLink, CheckCircle2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { roadmap, SITUATIONS, type Scores } from '@/lib/placement';
import principlesData from '@/negotiation/principles.json';
import scenariosData from '@/negotiation/scenarios.json';
import { InteractiveDrillModal } from './InteractiveDrillModal';

interface SkillsDrawerProps {
  scores: Scores | null;
  user: any;
}

export const SkillsDrawer: React.FC<SkillsDrawerProps> = ({ scores, user }) => {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [activeDrillId, setActiveDrillId] = useState<string | null>(null);
  const [videoModal, setVideoModal] = useState<{ title: string; videoId: string } | null>(null);
  const [dbVideos, setDbVideos] = useState<Record<string, string>>({});
  const [situationTrack, setSituationTrack] = useState<string>('employee');

  // Fetch situation track from sim_profiles
  useEffect(() => {
    if (!user?.id) return;
    supabase
      .from('sim_profiles')
      .select('initial_situation')
      .eq('id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.initial_situation) setSituationTrack(data.initial_situation);
      });
  }, [user?.id]);

  // Fetch YouTube IDs configured in skill_stages
  useEffect(() => {
    supabase
      .from('skill_stages' as any)
      .select('principle_id, youtube_video_id')
      .then(({ data }) => {
        if (data) {
          const map: Record<string, string> = {};
          data.forEach((r: any) => {
            if (r.youtube_video_id) map[r.principle_id] = r.youtube_video_id;
          });
          setDbVideos(map);
        }
      });
  }, []);

  // Calculate diagnostic unlock tier
  const maxTier = React.useMemo(() => {
    if (!scores) return 1; // Default Level 1
    const r = roadmap(scores);
    const start = r.start;
    if (r.allStrong || start === 'group-4') return 4;
    if (start === 'group-3' || r.strong.includes('group-2')) return 3;
    if (start === 'group-2' || r.strong.includes('group-1')) return 2;
    return 1;
  }, [scores]);

  // Unlock rule:
  // Stages 1-2: Level 1+ (everyone)
  // Stages 3-4: Level 2+
  // Stages 5-6: Level 3+
  // Stages 7-8: Level 4+
  const isUnlocked = (order: number) => {
    if (order <= 2) return true;
    if (order <= 4) return maxTier >= 2;
    if (order <= 6) return maxTier >= 3;
    return maxTier >= 4;
  };

  const unlockedCount = principlesData.filter((p) => isUnlocked(p.order)).length;
  const currentSit = SITUATIONS.find((s) => s.id === situationTrack) || SITUATIONS[1];

  // Helper to pick the best scenario for their track
  const getScenarioForPrinciple = (scenIds: string[]) => {
    const list = scenariosData.filter((s) => scenIds.includes(s.id));
    const matched = list.find((s) => s.tracks.includes(situationTrack));
    return matched || list[0] || scenariosData[0];
  };

  return (
    <>
          {/* Quiet Apple-Style Accessory Button */}
      <button
        onClick={() => setOpen(true)}
        className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium text-muted-foreground bg-muted/40 border border-border/50 hover:bg-muted/80 hover:text-foreground transition-all active:scale-95"
      >
        <Zap className="w-3.5 h-3.5 text-primary/80 transition-transform group-hover:scale-110" />
        <span>Skills Lab</span>
        <ChevronRight className="w-3 h-3 opacity-50 transition-transform group-hover:translate-x-0.5" />
      </button>


      {/* Slide-out Right Sheet */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto p-0 bg-background border-border">
          <div className="p-6 border-b border-border/60 bg-muted/20 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs font-semibold">
                ⚡ Real-World Financial Skills
              </Badge>
              <span className="text-xs font-mono text-muted-foreground">
                Diagnostic Level {maxTier}
              </span>
            </div>

            <SheetHeader className="text-left p-0 space-y-1">
              <SheetTitle className="text-2xl font-extrabold tracking-tight text-foreground">
                Negotiation Playbook
              </SheetTitle>
              <SheetDescription className="text-xs text-muted-foreground leading-relaxed">
                8 tactical principles tested against real Zambian markets, rent agreements, and employers. Unlocked based on your diagnostic baseline.
              </SheetDescription>
            </SheetHeader>

            {/* Learner Track Badge */}
            <div className="p-2.5 rounded-xl bg-card border border-border/80 flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Your Diagnostic Track:</span>
              <span className="font-semibold text-foreground">{currentSit.title}</span>
            </div>
          </div>

          {/* Principle Stages List */}
          <div className="p-6 space-y-4">
            {principlesData.map((p) => {
              const unlocked = isUnlocked(p.order);
              const ytId = dbVideos[p.id];
              const bestScen = getScenarioForPrinciple(p.practise.scenarios);

              return (
                <div
                  key={p.id}
                  className={`p-4 rounded-2xl border transition-all ${
                    unlocked
                      ? 'bg-card border-border/80 shadow-sm hover:border-primary/40'
                      : 'bg-muted/20 border-border/40 opacity-70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center border border-primary/20">
                        {p.order}
                      </span>
                      <h4 className="text-sm font-bold text-foreground">{p.title}</h4>
                    </div>

                    {unlocked ? (
                      <Badge variant="secondary" className="text-[10px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20">
                        Unlocked
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px] gap-1 text-muted-foreground">
                        <Lock className="w-2.5 h-2.5" />
                        <span>Level {p.order <= 4 ? 2 : p.order <= 6 ? 3 : 4}</span>
                      </Badge>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
                    {p.oneLine}
                  </p>

                  {unlocked ? (
                    <div className="space-y-2 pt-1 border-t border-border/40">
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Target Scenario:</span>
                        <span className="font-medium text-foreground">{bestScen.title}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        {ytId ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setVideoModal({ title: p.title, videoId: ytId })}
                            className="text-[11px] h-8 px-2 gap-1"
                          >
                            <Play className="w-3 h-3 text-primary" />
                            <span>Watch</span>
                          </Button>
                        ) : (
                          <div />
                        )}

                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setActiveDrillId(p.practise.drill)}
                          className="text-[11px] h-8 px-2 gap-1 font-semibold"
                        >
                          <Flame className="w-3 h-3 text-amber-500" />
                          <span>3-Min Drill</span>
                        </Button>

                        <Button
                          size="sm"
                          onClick={() => {
                            setOpen(false);
                            navigate(`/simulator?scenario=${bestScen.id}`);
                          }}
                          className="text-[11px] h-8 px-2 gap-1 font-semibold"
                        >
                          <span>Table</span>
                          <ExternalLink className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Lock className="w-3 h-3" />
                      <span>Complete earlier roadmap milestones to unlock this stage.</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>

      {/* 9:16 Vertical Shorts Preview Modal */}
      <Dialog open={!!videoModal} onOpenChange={(v) => !v && setVideoModal(null)}>
        <DialogContent className="max-w-sm p-4 bg-black/95 text-white border-border/40">
          <DialogHeader className="pb-2">
            <DialogTitle className="text-sm font-bold text-white">{videoModal?.title}</DialogTitle>
          </DialogHeader>
          {videoModal && (
            <div className="relative aspect-[9/16] w-full max-w-[280px] mx-auto rounded-2xl overflow-hidden bg-black border border-white/10 shadow-2xl">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoModal.videoId}?autoplay=1&modestbranding=1&rel=0`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={videoModal.title}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Interactive Drill Runner */}
      <InteractiveDrillModal
        drillId={activeDrillId}
        onClose={() => setActiveDrillId(null)}
        onLaunchScenario={() => {
          const principle = principlesData.find((p) => p.practise.drill === activeDrillId);
          if (principle) {
            const scen = getScenarioForPrinciple(principle.practise.scenarios);
            navigate(`/simulator?scenario=${scen.id}`);
          }
        }}
      />
    </>
  );
};
