import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Save, ExternalLink, CheckCircle2, Play, Sparkles } from 'lucide-react';

interface SkillStage {
  id?: string;
  stage_order: number;
  principle_id: string;
  title: string;
  one_line: string;
  youtube_url: string | null;
  youtube_video_id: string | null;
}

const DEFAULT_STAGES: SkillStage[] = [
  { stage_order: 1, principle_id: 'p1_numbers', title: 'Know your numbers', one_line: 'Decide your target, walk-away, and best alternative before you speak.', youtube_url: null, youtube_video_id: null },
  { stage_order: 2, principle_id: 'p2_interests', title: 'Find what they really want', one_line: 'Ask what matters. Behind every demand is a reason that costs you little.', youtube_url: null, youtube_video_id: null },
  { stage_order: 3, principle_id: 'p3_anchor', title: 'The first number', one_line: 'Make the first offer when you have market proof, or neutralize theirs calmly.', youtube_url: null, youtube_video_id: null },
  { stage_order: 4, principle_id: 'p4_evidence', title: 'Use proof, not pressure', one_line: 'Bring market rates, receipts, or board limits rather than arguing.', youtube_url: null, youtube_video_id: null },
  { stage_order: 5, principle_id: 'p5_trade', title: 'Trade, do not cave', one_line: 'Never give without getting. Package terms like payment timing or delivery.', youtube_url: null, youtube_video_id: null },
  { stage_order: 6, principle_id: 'p6_empathy', title: 'Listen first, calmly', one_line: 'Label their feelings and summarize their side before presenting yours.', youtube_url: null, youtube_video_id: null },
  { stage_order: 7, principle_id: 'p7_pressure', title: 'Stay calm under pressure', one_line: 'Use silence and time-outs to resist pressure and maintain leverage.', youtube_url: null, youtube_video_id: null },
  { stage_order: 8, principle_id: 'p8_boundaries', title: 'Say a kind no', one_line: 'Walk away respectfully when terms cross your limit, keeping the door open.', youtube_url: null, youtube_video_id: null },
];

function extractYouTubeId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  // Added shorts/ pattern:
  const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|shorts\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  return match ? match[1] : null;
}


export const AdminSkills: React.FC = () => {
  const [stages, setStages] = useState<SkillStage[]>(DEFAULT_STAGES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (supabase as any)
      .from('skill_stages')
      .select('*')
      .eq('skill_id', 'negotiation')
      .order('stage_order', { ascending: true })
      .then(({ data, error }: any) => {
        if (!error && data && data.length > 0) {
          // Merge with default stages so all 8 are always present
          const merged = DEFAULT_STAGES.map((def) => {
            const found = data.find((d: any) => d.stage_order === def.stage_order);
            return found ? { ...def, ...found } : def;
          });
          setStages(merged);
        }
        setLoading(false);
      });
  }, []);

  const handleUrlChange = (index: number, val: string) => {
    const updated = [...stages];
    const extractedId = extractYouTubeId(val);
    updated[index].youtube_url = val;
    updated[index].youtube_video_id = extractedId;
    setStages(updated);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updates = stages.map((s) => ({
        skill_id: 'negotiation',
        stage_order: s.stage_order,
        principle_id: s.principle_id,
        title: s.title,
        one_line: s.one_line,
        youtube_url: s.youtube_url,
        youtube_video_id: s.youtube_video_id,
        updated_at: new Date().toISOString(),
      }));

      const { error } = await (supabase as any)
        .from('skill_stages')
        .upsert(updates, { onConflict: 'skill_id,stage_order' });

      if (error) throw error;
      toast.success('Negotiation stage videos saved successfully.');
    } catch (err: any) {
      toast.error(`Failed to save: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground animate-pulse">
        Loading negotiation stages...
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Skill Curriculum
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Negotiation Skill Videos (8 Stages)
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Paste YouTube links for each stage. Videos render directly in the learner’s Prep Room.
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="rounded-full gap-2 px-6 self-start sm:self-auto font-semibold shadow-sm bg-emerald-600 hover:bg-emerald-500 text-white"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Videos'}</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {stages.map((stage, idx) => (
          <div
            key={stage.stage_order}
            className="p-5 rounded-2xl border border-border/70 bg-card shadow-sm space-y-4 hover:border-border transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs px-2.5 py-1 rounded-full bg-muted font-bold text-foreground">
                Stage {stage.stage_order}
              </span>
              {stage.youtube_video_id ? (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Video Ready
                </span>
              ) : (
                <span className="text-xs text-muted-foreground">No video attached</span>
              )}
            </div>

            <div>
              <h2 className="font-bold text-base text-foreground">{stage.title}</h2>
              <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                {stage.one_line}
              </p>
            </div>

            {/* Live Video Preview or Placeholder */}
            <div className="relative aspect-[9/16] max-w-[220px] mx-auto w-full rounded-2xl overflow-hidden bg-black/5 border border-border/60 flex items-center justify-center shadow-inner">
              {stage.youtube_video_id ? (
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${stage.youtube_video_id}?rel=0`}
                  title={stage.title}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-muted-foreground p-4 text-center">
                  <Play className="w-8 h-8 opacity-40" />
                  <span className="text-xs">Paste a YouTube link below to preview</span>
                </div>
              )}
            </div>

            {/* Input field */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-foreground">
                YouTube URL or Video ID
              </label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. https://youtu.be/... or video ID"
                  value={stage.youtube_url || ''}
                  onChange={(e) => handleUrlChange(idx, e.target.value)}
                  className="text-xs rounded-xl"
                />
                {stage.youtube_video_id && (
                  <a
                    href={`https://www.youtube.com/watch?v=${stage.youtube_video_id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl border border-border hover:bg-muted text-muted-foreground"
                    title="Open on YouTube"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminSkills;
