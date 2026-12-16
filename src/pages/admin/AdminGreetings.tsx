import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Trash2, CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Greeting {
  id: string;
  headline_prefix: string;
  subtitle: string;
  time_of_day: 'morning' | 'afternoon' | 'evening' | 'any';
  gender: 'female' | 'male' | 'all';
  tone: 'friendly' | 'professional' | 'both';
  is_active: boolean;
}

export default function AdminGreetings() {
  const [greetings, setGreetings] = useState<Greeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterTone, setFilterTone] = useState<string>('all');
  const { toast } = useToast();

  const [form, setForm] = useState({
    headline_prefix: '',
    subtitle: '',
    time_of_day: 'any',
    gender: 'all',
    tone: 'friendly',
  });

  const loadGreetings = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('learner_greetings' as any)
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setGreetings(data as Greeting[]);
    setLoading(false);
  };

  useEffect(() => {
    loadGreetings();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.headline_prefix.trim() || !form.subtitle.trim()) return;

    const { error } = await supabase.from('learner_greetings' as any).insert([form]);
    if (error) {
      toast({ title: 'Error adding greeting', description: error.message, variant: 'destructive' });
      return;
    }

    toast({ title: 'Greeting added!' });
    setForm({ headline_prefix: '', subtitle: '', time_of_day: 'any', gender: 'all', tone: 'friendly' });
    setShowForm(false);
    loadGreetings();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from('learner_greetings' as any).update({ is_active: !current }).eq('id', id);
    setGreetings((prev) => prev.map((g) => (g.id === id ? { ...g, is_active: !current } : g)));
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this greeting?')) return;
    await supabase.from('learner_greetings' as any).delete().eq('id', id);
    setGreetings((prev) => prev.filter((g) => g.id !== id));
    toast({ title: 'Greeting removed' });
  };

  const filtered = greetings.filter((g) => {
    if (filterTone === 'all') return true;
    return g.tone === filterTone || g.tone === 'both';
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            <span>Learner Greetings</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage the headline and subtitle greetings shown at the top of the FinLit Path.
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="rounded-full gap-2">
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Cancel' : 'Add Greeting'}</span>
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-sm">
          <h3 className="font-semibold text-base">New Greeting</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Headline Prefix</label>
              <Input
                placeholder="e.g. Good morning, Ba Ponono"
                value={form.headline_prefix}
                onChange={(e) => setForm({ ...form, headline_prefix: e.target.value })}
                required
              />
              <span className="text-[11px] text-muted-foreground">Learner name is appended automatically.</span>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Time of Day</label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.time_of_day}
                onChange={(e) => setForm({ ...form, time_of_day: e.target.value })}
              >
                <option value="any">Any time of day</option>
                <option value="morning">Morning (before 12:00)</option>
                <option value="afternoon">Afternoon (12:00 - 17:00)</option>
                <option value="evening">Evening (after 17:00)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Gender Target</label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}
              >
                <option value="all">All / Neutral</option>
                <option value="female">Female only</option>
                <option value="male">Male only</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1">Tone</label>
              <select
                className="w-full h-10 rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={form.tone}
                onChange={(e) => setForm({ ...form, tone: e.target.value })}
              >
                <option value="friendly">Friendly</option>
                <option value="professional">Professional</option>
                <option value="both">Both</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1">Subtitle</label>
            <Textarea
              placeholder="e.g. Ready to make moves today? Pick up right where you left off."
              rows={2}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              required
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="submit" className="rounded-full">Save Greeting</Button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        {['all', 'friendly', 'professional'].map((t) => (
          <button
            key={t}
            onClick={() => setFilterTone(t)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full capitalize transition-colors ${
              filterTone === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Loading greetings...</div>
      ) : filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">No greetings found.</div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((g) => (
            <div
              key={g.id}
              className={`p-4 rounded-2xl border transition-all flex items-start justify-between gap-4 ${
                g.is_active ? 'bg-card border-border' : 'bg-muted/30 border-dashed border-border/60 opacity-60'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold text-foreground text-sm">
                    {g.headline_prefix}, <span className="text-primary">[Learner]</span>!
                  </h4>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {g.time_of_day} · {g.gender} · {g.tone}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{g.subtitle}</p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => toggleActive(g.id, g.is_active)}
                  className="rounded-full h-8 px-2 text-xs"
                >
                  {g.is_active ? (
                    <span className="flex items-center gap-1 text-emerald-600"><CheckCircle2 className="w-4 h-4" /> Active</span>
                  ) : (
                    <span className="flex items-center gap-1 text-muted-foreground"><XCircle className="w-4 h-4" /> Inactive</span>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleDelete(g.id)}
                  className="rounded-full h-8 w-8 p-0 text-destructive hover:text-destructive"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
