import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { 
  MessageSquare, 
  Flame, 
  Eye, 
  FastForward, 
  MessageCircle, 
  Repeat, 
  BookMarked, 
  Zap, 
  ArrowRight, 
  Sparkles, 
  Lock, 
  X,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

interface SkillItem {
  id: string;
  num: string;
  title: string;
  labName: string;
  tagline: string;
  mechanics: string;
  learningOutcome: string;
  status: 'live' | 'upcoming';
  icon: React.ComponentType<{ className?: string }>;
  accentColor: string; // Tailwind accent badge
  ambientGradient: string; // Apple atmospheric glow
  glowBorder: string;
}

const SKILLS_CATALOG: SkillItem[] = [
  {
    id: 'negotiation',
    num: '01',
    title: 'Negotiating',
    labName: 'Negotiation Table',
    tagline: 'A counterpart with goals and a hidden walk-away point.',
    mechanics: 'Step into high-stakes commercial dialogues (Soweto wholesale, transport contracts, retainer fees). Read the counterpart’s resistance, propose trades, and defend your boundaries.',
    learningOutcome: 'Scored both on financial outcome and on preserving the business relationship afterwards.',
    status: 'live',
    icon: MessageSquare,
    accentColor: 'text-primary bg-primary/10 border-primary/25',
    ambientGradient: 'from-emerald-500/25 via-emerald-600/10 to-transparent',
    glowBorder: 'group-hover:border-primary/50',
  },
  {
    id: 'urge-control',
    num: '02',
    title: 'Urge Control',
    labName: 'Urge Lab',
    tagline: 'A "wanting" meter rises and the learner picks tactical brakes.',
    mechanics: 'Simulate high-dopamine spending triggers. Pick your tactical defense before the impulse peaks: wait 24 hours, transfer the money out of reach, tell an accountability partner, or swap the want for a low-cost alternative.',
    learningOutcome: 'See which psychological tactic halts which specific urge, and replay scenarios to build automatic muscle memory.',
    status: 'upcoming',
    icon: Flame,
    accentColor: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    ambientGradient: 'from-rose-500/20 via-amber-500/10 to-transparent',
    glowBorder: 'group-hover:border-rose-500/40',
  },
  {
    id: 'opportunities',
    num: '03',
    title: 'Evaluating Opportunities',
    labName: 'Opportunity Desk',
    tagline: 'Three offers arrive. Ask the hard questions before deciding.',
    mechanics: 'Analyze pitches, side-hustles, and investment proposals. Before committing capital, interrogate the deal: Who physically holds the money? What is verifiable proof? What is the guaranteed exit path?',
    learningOutcome: 'Outcomes arrive simulated months later, training you to resist hype and wait for empirical evidence.',
    status: 'upcoming',
    icon: Eye,
    accentColor: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    ambientGradient: 'from-indigo-500/20 via-sky-500/10 to-transparent',
    glowBorder: 'group-hover:border-indigo-500/40',
  },
  {
    id: 'money-at-work',
    num: '04',
    title: 'Putting Money to Work',
    labName: 'Fast-Forward Lab',
    tagline: 'Deploy K1,000 over 12 accelerated months with real surprises.',
    mechanics: 'Allocate starting capital across short-term trade, high-yield mobile funds, livestock, or business equipment. Advance through simulated months filled with unexpected macro shifts and localized shocks.',
    learningOutcome: 'Directly compare the outcome of the path you chose against the paths you didn’t take.',
    status: 'upcoming',
    icon: FastForward,
    accentColor: 'text-teal-400 bg-teal-500/10 border-teal-500/20',
    ambientGradient: 'from-teal-500/20 via-emerald-500/10 to-transparent',
    glowBorder: 'group-hover:border-teal-500/40',
  },
  {
    id: 'social-pressure',
    num: '05',
    title: 'Pressure from Others',
    labName: 'Group Chat',
    tagline: 'Cousin asks, friends invite, a "doubling" scheme message drops.',
    mechanics: 'Enter an authentic simulated Zambian chat environment. Relatives ask for emergency cash, social circles push lifestyle spending, and suspicious schemes promise fast returns.',
    learningOutcome: 'Rehearse polite, firm refusal scripts without damaging personal relationships or feeling guilty.',
    status: 'upcoming',
    icon: MessageCircle,
    accentColor: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
    ambientGradient: 'from-purple-500/20 via-pink-500/10 to-transparent',
    glowBorder: 'group-hover:border-purple-500/40',
  },
  {
    id: 'consistency',
    num: '06',
    title: 'Consistency',
    labName: 'If-Then Plans',
    tagline: '"When X happens, I will do Y", stress-tested by the world.',
    mechanics: 'Build concrete contingency blueprints for financial friction. When plans predictably break under life stress, analyze the breakdown point and calibrate realistic adjustments.',
    learningOutcome: 'Experience how rigid plans fail on schedule and learn to engineer adaptive, resilient habits.',
    status: 'upcoming',
    icon: Repeat,
    accentColor: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
    ambientGradient: 'from-sky-500/20 via-blue-500/10 to-transparent',
    glowBorder: 'group-hover:border-sky-500/40',
  },
  {
    id: 'growth-journal',
    num: '07',
    title: 'Growth & Self-Knowledge',
    labName: 'Decision Journal',
    tagline: 'Record Chosen, Expected, and Actual to expose hidden patterns.',
    mechanics: 'Document major financial decisions before execution. Review the post-mortem analysis as Fin highlights systemic behavioral habits (e.g., "you choose the quick option when stress is high").',
    learningOutcome: 'Uncover subconscious cognitive blind spots and watch your personal judgment index mature over time.',
    status: 'upcoming',
    icon: BookMarked,
    accentColor: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    ambientGradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
    glowBorder: 'group-hover:border-amber-500/40',
  },
];

export const SkillsHub: React.FC = () => {
  const navigate = useNavigate();
  const [activePreview, setActivePreview] = useState<SkillItem | null>(null);

  return (
    <Layout>
      <div className="min-h-screen bg-background relative overflow-hidden pb-24">
        {/* Subtle Ambient Background Lighting */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[450px] bg-gradient-to-b from-primary/10 via-primary/5 to-transparent blur-3xl pointer-events-none -z-10" />

        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14">
          
          {/* Header Section */}
          <div className="text-center max-w-2xl mx-auto mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold mb-4 backdrop-blur-sm">
              <Zap className="w-3.5 h-3.5 fill-primary/30" />
              <span>Practical Skills Lab</span>
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-primary/15 border border-primary/30 leading-none">
                Beta
              </span>
            </div>
            
            <h1 className="text-3xl sm:text-5xl font-extrabold text-foreground tracking-tight mb-4">
              Real-World Money Decisions. <br className="hidden sm:inline" />
              <span className="text-muted-foreground font-normal">Zero Real-World Risk.</span>
            </h1>
            
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
              Financial literacy isn’t just concepts on paper. Build instinct, emotional control, and tactical discipline across 7 specialized simulation environments.
            </p>
          </div>

          {/* Featured Hero Card: Skill 01 (Live Now) */}
          <div className="mb-10">
            {(() => {
              const liveSkill = SKILLS_CATALOG[0];
              const Icon = liveSkill.icon;
              return (
                <div className="group relative rounded-3xl p-px bg-gradient-to-b from-primary/40 via-primary/15 to-border/40 shadow-xl overflow-hidden transition-all duration-300 hover:shadow-primary/10">
                  {/* Atmospheric Glow */}
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/15 via-emerald-500/5 to-transparent opacity-80 group-hover:opacity-100 transition-opacity blur-2xl" />

                  <div className="relative rounded-[23px] bg-card/90 backdrop-blur-xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 border border-border/40">
                    <div className="space-y-4 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-primary px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20">
                          Skill {liveSkill.num} · Live Interactive
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                          Active
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-inner">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div>
                          <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                            {liveSkill.title}
                          </h2>
                          <p className="text-xs sm:text-sm font-medium text-primary">
                            {liveSkill.labName}
                          </p>
                        </div>
                      </div>

                      <p className="text-sm text-foreground/90 font-medium leading-relaxed">
                        {liveSkill.tagline}
                      </p>
                      
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {liveSkill.mechanics}
                      </p>

                      <div className="inline-flex items-center gap-2 text-xs text-muted-foreground bg-muted/40 px-3 py-1.5 rounded-lg border border-border/50">
                        <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
                        <span>{liveSkill.learningOutcome}</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
                      <Button
                        size="lg"
                        onClick={() => navigate('/simulator')}
                        className="rounded-2xl font-semibold gap-2 shadow-lg shadow-primary/20 h-12 px-6 active:scale-[0.98]"
                      >
                        <span>Launch Negotiation Table</span>
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setActivePreview(liveSkill)}
                        className="rounded-2xl text-xs text-muted-foreground hover:text-foreground h-10 border-border/60"
                      >
                        View Lab Mechanics
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Grid of All Skills with Tailored Ambient Colour Halos */}
          <div className="space-y-4 mb-6">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
              Complete Skills Pipeline
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {SKILLS_CATALOG.slice(1).map((skill) => {
              const Icon = skill.icon;
              return (
                <div
                  key={skill.id}
                  onClick={() => setActivePreview(skill)}
                  className={`group relative rounded-2xl p-px transition-all duration-300 cursor-pointer hover:-translate-y-0.5 active:scale-[0.99]`}
                >
                  {/* Apple Ambient Glow Behind Card */}
                  <div
                    className={`absolute -inset-px rounded-2xl bg-gradient-to-br ${skill.ambientGradient} opacity-30 group-hover:opacity-100 blur-lg transition-all duration-500`}
                  />

                  {/* Frosted Acrylic Card Body */}
                  <div
                    className={`relative h-full rounded-[15px] bg-card/85 backdrop-blur-md p-5 sm:p-6 flex flex-col justify-between border border-border/60 ${skill.glowBorder} transition-colors`}
                  >
                    <div>
                      {/* Top Bar with Number & Status Pill */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-semibold text-muted-foreground">
                            Skill {skill.num}
                          </span>
                          <span className="text-muted-foreground/40 text-xs">·</span>
                          <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${skill.accentColor}`}>
                            {skill.labName}
                          </span>
                        </div>
                        <span className="text-[10px] font-medium text-muted-foreground/80 flex items-center gap-1 bg-muted/60 px-2 py-0.5 rounded-full border border-border/40">
                          <Lock className="w-2.5 h-2.5" />
                          <span>In Development</span>
                        </span>
                      </div>

                      {/* Icon & Title */}
                      <div className="flex items-start gap-3.5 mb-3">
                        <div className="w-10 h-10 rounded-xl bg-muted/80 border border-border/60 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                          <Icon className="w-5 h-5 text-foreground/80" />
                        </div>
                        <div>
                          <h4 className="font-bold text-foreground text-base group-hover:text-primary transition-colors">
                            {skill.title}
                          </h4>
                          <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                            {skill.tagline}
                          </p>
                        </div>
                      </div>

                      {/* Short Description */}
                      <p className="text-xs text-muted-foreground/90 leading-relaxed mb-4 line-clamp-2">
                        {skill.mechanics}
                      </p>
                    </div>

                    {/* Card Footer */}
                    <div className="pt-3 border-t border-border/40 flex items-center justify-between text-xs text-muted-foreground group-hover:text-foreground transition-colors">
                      <span className="text-[11px] font-medium">Explore Blueprint</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* Apple Sheet/Modal: Detailed Lab Preview */}
        <AnimatePresence>
          {activePreview && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setActivePreview(null)}
                className="absolute inset-0 bg-background/80 backdrop-blur-md"
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="relative w-full max-w-lg rounded-3xl bg-card border border-border/80 shadow-2xl p-6 sm:p-8 overflow-hidden z-10"
              >
                {/* Modal Ambient Top Glow */}
                <div className={`absolute top-0 left-0 right-0 h-32 bg-gradient-to-b ${activePreview.ambientGradient} opacity-60 blur-2xl pointer-events-none`} />

                <div className="relative">
                  <div className="flex items-center justify-between mb-4">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${activePreview.accentColor}`}>
                      Skill {activePreview.num} · {activePreview.labName}
                    </span>
                    <button
                      onClick={() => setActivePreview(null)}
                      className="w-8 h-8 rounded-full bg-muted/60 hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <h3 className="text-2xl font-bold text-foreground mb-1">
                    {activePreview.title}
                  </h3>
                  <p className="text-sm font-medium text-muted-foreground mb-6">
                    {activePreview.tagline}
                  </p>

                  <div className="space-y-4 mb-6">
                    <div className="rounded-2xl bg-muted/30 border border-border/50 p-4">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-foreground mb-1.5 flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-primary" />
                        <span>Interactive Mechanics</span>
                      </h5>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {activePreview.mechanics}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-muted/30 border border-border/50 p-4">
                      <h5 className="text-xs font-bold uppercase tracking-wider text-foreground mb-1.5 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                        <span>What You Build</span>
                      </h5>
                      <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                        {activePreview.learningOutcome}
                      </p>
                    </div>
                  </div>

                  {activePreview.status === 'live' ? (
                    <Button
                      onClick={() => {
                        setActivePreview(null);
                        navigate('/simulator');
                      }}
                      className="w-full rounded-2xl h-11 font-semibold gap-2"
                    >
                      <span>Enter Negotiation Table</span>
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      onClick={() => setActivePreview(null)}
                      className="w-full rounded-2xl h-11 text-xs font-medium"
                    >
                      Back to Skills Hub
                    </Button>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

      </div>
    </Layout>
  );
};

export default SkillsHub;
