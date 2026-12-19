import { useEffect, useState } from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { Award, Phone, ExternalLink, Check } from 'lucide-react';
import { CertificateDialog } from '@/components/certificates/CertificateDialog';
import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { LearnerAvatar } from '@/components/community/LearnerAvatar';
import { whatsappInvite } from '@/lib/invite';

export const AVATARS = ['🦁', '🐘', '🦒', '🦓', '🐆', '🦅', '🐊', '🦬', '🌍', '🌻', '⚡', '🚀', '💡', '🎯', '🌳', '🪙'];

const Account = () => {
  const { user, isLoading, signOut } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [f, setF] = useState({ 
    full_name: '', 
    display_name: '', 
    avatar: '🦁', 
    town: '', 
    age: '', 
    bio: '', 
    show_publicly: false, 
    avatar_url: '', 
    id: '',
    gender: '' as 'female' | 'male' | '',
    greeting_tone: 'friendly' as 'friendly' | 'professional'
  });
  const [pw, setPw] = useState({ a: '', b: '' });
  const [busy, setBusy] = useState(false);
   const [certificates, setCertificates] = useState<Array<{ module_slug: string; completed_at: string; score?: number }>>([]);
   const [waPhone, setWaPhone] = useState('');
  const [waLoading, setWaLoading] = useState(false);
  const [waSaved, setWaSaved] = useState(false);
  const [isWaLinked, setIsWaLinked] = useState(false);

  // Load existing linked WhatsApp number
  useEffect(() => {
    if (!user?.id) return;
    const fetchWaContact = async () => {
      const { data } = await supabase
        .from('whatsapp_contacts')
        .select('phone')
        .eq('user_id', user.id)
        .maybeSingle();

      if (data?.phone) {
        setWaPhone(data.phone.startsWith('260') ? `+${data.phone}` : data.phone);
        setIsWaLinked(true);
      } else {
        setIsWaLinked(false);
      }
    };

    fetchWaContact();
  }, [user?.id]);


    const generateLinkCode = () => {
    const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    return "FL-" + Array.from(bytes).map((b) => chars[b % chars.length]).join("");
  };

  const sha256Hex = async (str: string) => {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  };

  const handleUpdateWaPhone = async () => {
    if (!user?.id) return;
    const cleanDigits = waPhone.replace(/\D/g, "");
    let fullPhone = cleanDigits;

    if (cleanDigits.startsWith("260")) {
      fullPhone = cleanDigits;
    } else if (cleanDigits.startsWith("0")) {
      fullPhone = `260${cleanDigits.slice(1)}`;
    } else if (cleanDigits.length === 9) {
      fullPhone = `260${cleanDigits}`;
    }

    if (fullPhone.length < 12) {
      toast({
        title: "Invalid phone number",
        description: "Please enter a valid 10-digit Zambian number (e.g. 097... or 076...).",
        variant: "destructive",
      });
      return;
    }

    setWaLoading(true);
    try {
      const code = generateLinkCode();
      const tokenHash = await sha256Hex(code);

      // Call the SECURITY DEFINER RPC so table RLS cannot block it
      const { error: rpcErr } = await supabase.rpc('create_whatsapp_link_token' as any, {
        p_phone: fullPhone,
        p_code: code,
        p_token_hash: tokenHash,
        p_purpose: 'change_number',
      });

      if (rpcErr) {
        throw new Error(rpcErr.message || 'Failed to register verification code.');
      }

      setWaSaved(true);
      toast({
        title: 'Opening WhatsApp...',
        description: 'Send the prefilled message to confirm your number!',
      });

      const prefill = `Hi Fin, I'm confirming my WhatsApp number on FinLit! [Ref: ${code}]`;
      const waUrl = `https://wa.me/260958213083?text=${encodeURIComponent(prefill)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      toast({
        title: 'Failed to update number',
        description: err.message || 'Please try again later.',
        variant: 'destructive',
      });
    } finally {
      setWaLoading(false);
    }
  

  };



  const [activeCert, setActiveCert] = useState<{ slug: string; score?: number } | null>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('module_progress')
      .select('module_slug, completed_at, score, quiz_correct')
      .eq('user_id', user.id)
      .not('completed_at', 'is', null)
      .order('completed_at', { ascending: false })
      .then(({ data }) => {
        if (data) {
          setCertificates(
            data.map((d: any) => ({
              module_slug: d.module_slug,
              completed_at: d.completed_at,
              score: d.score ?? d.quiz_correct ?? 85,
            }))
          );
        }
      });
  }, [user?.id]);

  useEffect(() => {
    if (!user) return;
     supabase.from('profiles').select('id,full_name,display_name,avatar,avatar_url,town,age,bio,show_publicly,gender,greeting_tone').eq('user_id', user.id).maybeSingle()
      .then(({ data }: any) => data && setF({
        full_name: data.full_name || '', display_name: data.display_name || '', avatar: data.avatar || '🦁',
        town: data.town || '', age: data.age ? String(data.age) : '', bio: data.bio || '', show_publicly: !!data.show_publicly, avatar_url: data.avatar_url || '', id: data.id,
        gender: data.gender || '',
        greeting_tone: data.greeting_tone || 'friendly',
      }));
  }, [user?.id]);

  if (isLoading) return null;
  if (!user) return <Navigate to="/login?mode=signin&next=/account" replace />;

  const save = async () => {
    setBusy(true);
       const { error } = await supabase.from('profiles').update({
      full_name: f.full_name.trim().slice(0, 80), display_name: f.display_name.trim().slice(0, 40) || null,
      avatar: f.avatar, town: f.town.trim().slice(0, 40) || null, age: (() => { const n = parseInt(f.age, 10); return n >= 5 && n <= 120 ? n : null; })(), bio: f.bio.trim().slice(0, 140) || null,
      show_publicly: f.show_publicly, avatar_url: f.avatar_url || null,
      gender: f.gender || null,
      greeting_tone: f.greeting_tone || 'friendly',
    } as any).eq('user_id', user.id);
    if (!error && !f.avatar_url) {
      const { data: files } = await supabase.storage.from('avatars').list(user.id);
      if (files?.length) await supabase.storage.from('avatars').remove(files.map((x) => `${user.id}/${x.name}`));
    }
    setBusy(false);
    toast(error ? { title: 'Could not save', description: error.message, variant: 'destructive' } : { title: 'Profile saved' });
  };

  const changePw = async () => {
    if (pw.a.length < 6) return toast({ title: 'Use at least 6 characters', variant: 'destructive' });
    if (pw.a !== pw.b) return toast({ title: 'The two passwords do not match', variant: 'destructive' });
    const { error } = await supabase.auth.updateUser({ password: pw.a });
    if (!error) setPw({ a: '', b: '' });
    toast(error ? { title: 'Could not change password', description: error.message, variant: 'destructive' } : { title: 'Password changed' });
  };

  const removeOldAvatar = async (oldVal: string, keep?: string) => {
    if (!oldVal) return;
    const m = oldVal.match(/avatars\/([^?]+)/);
    const old = m ? decodeURIComponent(m[1]) : oldVal;
    if (old && old !== keep && old.startsWith(`${user.id}/`)) await supabase.storage.from('avatars').remove([old]);
  };

  const upload = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast({ title: 'Please pick a photo', variant: 'destructive' });
    if (file.size > 3 * 1024 * 1024) return toast({ title: 'Photo must be under 3MB', variant: 'destructive' });
    setBusy(true);
    const path = `${user.id}/${Date.now()}.${(file.name.split('.').pop() || 'jpg').toLowerCase()}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: true });
    const updateRes = error ? { error } : await supabase.from('profiles').update({ avatar_url: path }).eq('user_id', user.id);
    if (!updateRes.error) {
      await removeOldAvatar(f.avatar_url, path);
    }
    setBusy(false);
    if (updateRes.error) return toast({ title: 'Upload failed', description: updateRes.error.message, variant: 'destructive' });
    setF((p) => ({ ...p, avatar_url: path }));
    toast({ title: 'Photo updated' });
  };

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <Layout>
      <section className="container mx-auto px-4 pt-32 pb-16 max-w-2xl space-y-8">
        <div className="flex items-center gap-4">
          <LearnerAvatar profileId={f.id} url={f.avatar_url} emoji={f.avatar} size={64} />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold text-foreground">My account</h1>
            <p className="text-sm text-muted-foreground break-all">{user.email}</p>
          </div>
        </div>


        <div className="bg-card rounded-2xl p-6 shadow-soft space-y-5">
          <h2 className="font-semibold text-foreground">Profile</h2>
          <div className="flex items-center gap-4">
            <LearnerAvatar profileId={f.id} url={f.avatar_url} emoji={f.avatar} size={80} />
            <div className="space-y-2">
              <Label htmlFor="photo" className="inline-flex cursor-pointer rounded-full border border-border px-4 py-2 text-sm font-medium hover:bg-accent">{f.avatar_url ? 'Change photo' : 'Upload a photo'}</Label>
              <input id="photo" type="file" accept="image/*" className="hidden" onChange={(e) => upload(e.target.files?.[0])} />
              {f.avatar_url && <button type="button" className="block text-xs text-muted-foreground underline" onClick={() => setF({ ...f, avatar_url: '' })}>Use an emoji instead (then save)</button>}
            </div>
          </div>
          <div>
            <Label>Or pick an emoji</Label>
            <div className="grid grid-cols-8 gap-2 mt-2">
              {AVATARS.map((a) => (
                <button key={a} type="button" onClick={() => setF({ ...f, avatar: a })} aria-label={`Avatar ${a}`}
                  className={`aspect-square rounded-xl text-2xl grid place-items-center border ${f.avatar === a ? 'border-primary bg-accent' : 'border-border bg-background'}`}>{a}</button>
              ))}
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
                       <div>
              <Label>Full name (for certificates)</Label>
              <Input value={f.full_name} onChange={set('full_name')} maxLength={80} placeholder="e.g. Joseph Peter Chabinga" />
            </div>
            <div>
              <Label>Nickname (what Fin calls you)</Label>
              <Input value={f.display_name} onChange={set('display_name')} maxLength={40} placeholder="e.g. Joseph, Babz or Ba Ponono" />
            </div>

            <div className="sm:col-span-2"><Label>Town (optional)</Label><Input value={f.town} onChange={set('town')} maxLength={40} placeholder="e.g. Kitwe" /></div>
                    <div className="sm:col-span-2"><Label>Age</Label><Input type="number" inputMode="numeric" min={5} max={120} value={f.age} onChange={set('age')} placeholder="e.g. 24" /></div>

            {/* Gender Selection */}
            <div>
              <Label>Gender</Label>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => setF({ ...f, gender: f.gender === 'female' ? '' : 'female' })}
                  className={`py-2 px-3 text-sm rounded-xl font-medium border transition-colors ${
                    f.gender === 'female'
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border bg-background text-muted-foreground'
                  }`}
                >
                  Female
                </button>
                <button
                  type="button"
                  onClick={() => setF({ ...f, gender: f.gender === 'male' ? '' : 'male' })}
                  className={`py-2 px-3 text-sm rounded-xl font-medium border transition-colors ${
                    f.gender === 'male'
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border bg-background text-muted-foreground'
                  }`}
                >
                  Male
                </button>
              </div>
            </div>

            {/* Greeting Tone Selection */}
            <div>
              <Label>Greeting Tone</Label>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => setF({ ...f, greeting_tone: 'friendly' })}
                  className={`py-2 px-3 text-sm rounded-xl font-medium border transition-colors ${
                    f.greeting_tone === 'friendly'
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border bg-background text-muted-foreground'
                  }`}
                >
                  Friendly & Warm
                </button>
                <button
                  type="button"
                  onClick={() => setF({ ...f, greeting_tone: 'professional' })}
                  className={`py-2 px-3 text-sm rounded-xl font-medium border transition-colors ${
                    f.greeting_tone === 'professional'
                      ? 'border-primary bg-primary/10 text-primary font-semibold'
                      : 'border-border bg-background text-muted-foreground'
                  }`}
                >
                  Strictly Professional
                </button>
              </div>
            </div>

            <div className="sm:col-span-2"><Label>A line about you (optional)</Label><Textarea value={f.bio} onChange={set('bio')} maxLength={140} rows={2} placeholder="e.g. Saving up for my first tuck shop" /></div>
          </div>
          <div className="flex items-start justify-between gap-4 rounded-xl bg-muted/50 p-4">
            <div>
              <p className="font-medium text-foreground">Show me on Friends of FinLit</p>
              <p className="text-sm text-muted-foreground">Your avatar, name, town and line appear on the About page as a FinLit Learner. Your email is never shown.</p>
            </div>
            <Switch checked={f.show_publicly} onCheckedChange={(v) => setF({ ...f, show_publicly: v })} aria-label="Show me on Friends of FinLit" />
          </div>
          <Button onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</Button>
        </div>

        {f.id && (
          <div className="bg-card rounded-2xl p-6 shadow-soft space-y-3">
            <h2 className="font-semibold text-foreground">Invite friends</h2>
            <p className="text-sm text-muted-foreground">Share your FinLit card. Friends who add you can see your streak, lessons and Yungsta mood — never your email or age.</p>
            <div className="flex flex-wrap gap-2">
              <a href={whatsappInvite(f.id)} target="_blank" rel="noreferrer"><Button className="rounded-full">Share on WhatsApp</Button></a>
              <Link to={`/u/${f.id}`}><Button variant="outline" className="rounded-full">View my card</Button></Link>
            </div>
          </div>
        )}
        {/* Earned Certificates Shelf */}
        <div className="bg-card rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-foreground flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                <span>Earned Certificates</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Official verified certificates for completed FinLit lessons.
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-primary/10 text-primary font-semibold">
              {certificates.length} Earned
            </span>
          </div>

          {certificates.length === 0 ? (
            <div className="text-center py-6 border border-dashed border-border rounded-xl">
              <p className="text-sm text-muted-foreground">Complete lessons and hot-seats to earn certificates.</p>
              <Button variant="link" onClick={() => navigate('/modules')} className="text-xs mt-1">
                Go to Lessons →
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {certificates.map((cert) => (
                <div
                  key={cert.module_slug}
                  className="flex items-center justify-between p-3.5 rounded-xl border border-border/70 bg-background/50 hover:border-primary/50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm truncate">
                      {cert.module_slug.replace(/^module-/, 'Module ').toUpperCase()}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Awarded {new Date(cert.completed_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                    </p>
                  </div>
                                   <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveCert({ slug: cert.module_slug, score: cert.score })}
                    className="rounded-full text-xs shrink-0"
                  >
                    View
                  </Button>

                </div>
              ))}
            </div>
          )}
        </div>

           {activeCert && (
        <CertificateDialog
          open={!!activeCert}
          onOpenChange={(open) => !open && setActiveCert(null)}
          slug={activeCert.slug}
          learnerName={f.full_name || f.display_name || 'FinLit Scholar'}
          score={activeCert.score}
        />
      )}



                   {/* WhatsApp Fin Study Buddy Card */}
        <div className="bg-card rounded-2xl p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-foreground">WhatsApp Study Buddy</h2>
                  {isWaLinked ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      <Check className="w-3 h-3" /> Linked
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                      Not linked
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">Receive certificates and message Fin directly on WhatsApp</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="wa-phone">Your WhatsApp Number</Label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                id="wa-phone"
                type="tel"
                placeholder="e.g. 097 123 4567 or +260..."
                value={waPhone}
                onChange={(e) => {
                  setWaPhone(e.target.value);
                  setWaSaved(false);
                }}
                className="max-w-md"
              />
              <Button
                onClick={handleUpdateWaPhone}
                disabled={waLoading || !waPhone.trim()}
                className="gap-1.5 shrink-0"
              >
                {waLoading ? 'Saving...' : 'Update & Open WhatsApp'}
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              When WhatsApp opens, tap send without changing the prefilled message so Fin can link your account.
            </p>
            {isWaLinked && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1.5 pt-1">
                <Check className="w-3.5 h-3.5 shrink-0" /> Your WhatsApp is linked. Fin will deliver earned certificates here.
              </p>
            )}
          </div>
        </div>



        <div className="bg-card rounded-2xl p-6 shadow-soft space-y-4">
          <h2 className="font-semibold text-foreground">Change password</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div><Label>New password</Label><Input type="password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></div>
            <div><Label>Type it again</Label><Input type="password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></div>
          </div>
          <Button variant="outline" onClick={changePw}>Update password</Button>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link to="/modules"><Button variant="outline">Back to my lessons</Button></Link>
          <Button variant="ghost" onClick={() => signOut()}>Sign out</Button>
        </div>
      </section>
    </Layout>
  );
};

export default Account;
