import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Video, Save, ExternalLink, CheckCircle2, Play, Sparkles } from 'lucide-react';

interface SkillStage {
  id: string;
  stage_order: number;
  principle_id: string;
  title: string;
  one_line: string;
  youtube_url: string | null;
  youtube_video_id: string | null;
}

function extractYouTubeId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  return match ? match[1] : null;
}

export const AdminSkills: React.FC = () => {
  const [stages, setStages] = useState<SkillStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('skill_stages')
      .select('*')
      .eq('skill_id', 'negotiation')
      .order('stage_order', { ascending: true })
      .then(({ data, error }) => {
        if (!error && data) setStages(data as SkillStage[]);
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
        id: s.id,
        skill_id: 'negotiation',
        stage_order: s.stage_order,
        principle_id: s.principle_id,
        title: s.title,
        youtube_url: s.youtube_url,
        youtube_video_id: s.youtube_video_id,
        updated_at: new Date().toISOString(),
      }));

      const { error } = await supabase.from('skill_stages').upsert(updates);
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
      <div className="p-8 text-center text-sm text-muted-foreground">
        Loading negotiation stages...
      </div>
    );
  }

  return (
    <div className="p-6 sm:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20 mb-2">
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
          className="rounded-full gap-2 px-6 self-start sm:self-auto font-semibold shadow-sm"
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
                <span className="inline-flex items-center gap-1 text-xs text-primary font-medium">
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
            <div className="relative aspect-video rounded-xl overflow-hidden bg-black/5 border border-border/60 flex items-center justify-center">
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
                  placeholder="e.g. https://youtu.be/..."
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
