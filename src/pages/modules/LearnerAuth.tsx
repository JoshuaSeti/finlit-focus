import { useEffect, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Lock, Mail, User, AlertCircle, Smile } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import finlitLogo from '@/assets/finlit-logo.png';

const LearnerAuth = () => {
  const navigate = useNavigate();
  const { signIn, user, isLoading: authLoading } = useAuth();
  const [params] = useSearchParams();
  const raw = params.get('next') || '/modules';
  const next = raw.startsWith('/') && !raw.startsWith('//') ? raw : '/modules';
  // People arriving from the twin game get the shortest form: name, email, password.
  const fromTwin = next.startsWith('/twin');
  const [mode, setMode] = useState<'signin' | 'signup'>(params.get('mode') === 'signin' ? 'signin' : 'signup');
  const [fullName, setFullName] = useState('');
  const [nickname, setNickname] = useState(params.get('name') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [greetingTone, setGreetingTone] = useState<'friendly' | 'professional'>('friendly');

  useEffect(() => {
    if (!authLoading && user) navigate(next, { replace: true });
  }, [authLoading, user, navigate, next]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setIsLoading(true);

    if (mode === 'signin') {
      const { error } = await signIn(email, password);
      setIsLoading(false);
      if (error) {
        setError('Invalid email or password.');
        return;
      }
      navigate(next);
      return;
    }

     const { data, error: signUpError } = await supabase.auth.signUp({
  email,
  password,
  options: {
    emailRedirectTo: `${window.location.origin}${next}`,
    data: { 
      full_name: fullName.trim(),
      display_name: nickname.trim() || fullName.trim().split(/\s+/)[0],
      greeting_tone: greetingTone,
    },
  },
});


    setIsLoading(false);

    if (signUpError) {
      setError(
        signUpError.message.toLowerCase().includes('already')
          ? 'That email already has an account. Try signing in instead.'
          : signUpError.message,
      );
      return;
    }

    if (data.session) {
      navigate(next);
    } else {
      setNotice('Check your email to confirm your account, then come back and sign in.');
      setMode('signin');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-800 via-green-700 to-green-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <img src={finlitLogo} alt="FinLit" className="h-16 mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground">FinLit Lessons</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Create a free account to save your lesson progress, certificates and yungsta.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-3 text-destructive">
              <AlertCircle size={20} />
              <span className="text-sm">{error}</span>
            </div>
          )}
          {notice && (
            <div className="mb-6 p-4 bg-primary/10 border border-primary/20 rounded-lg text-sm text-foreground">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
                       {mode === 'signup' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name (for certificates)</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <Input
                      id="fullName"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Joseph Chabinga"
                      className="pl-10"
                    />
                  </div>
                </div>

                {!fromTwin && (
                <div className="space-y-2">
                  <Label htmlFor="nickname">
                    Nickname <span className="text-xs text-muted-foreground font-normal">(what Fin calls you)</span>
                  </Label>
                  <div className="relative">
                    <Smile className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <Input
                      id="nickname"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      placeholder="e.g. Joseph, Mwila, or Ba Ponono"
                      className="pl-10"
                    />
                  </div>
                </div>
                )}
              </>
            )}


            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-10"
                />
              </div>
            </div>
{mode === 'signup' && !fromTwin && (
<div className="space-y-2">
  <Label className="text-xs text-muted-foreground">Fin's Greeting Tone</Label>
  <div className="grid grid-cols-2 gap-2">
    <button
      type="button"
      onClick={() => setGreetingTone('friendly')}
      className={`py-2 px-3 text-xs rounded-xl font-medium border transition-colors ${
        greetingTone === 'friendly'
          ? 'border-primary bg-primary/10 text-primary font-semibold'
          : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
      }`}
    >
      Friendly & Casual
    </button>
    <button
      type="button"
      onClick={() => setGreetingTone('professional')}
      className={`py-2 px-3 text-xs rounded-xl font-medium border transition-colors ${
        greetingTone === 'professional'
          ? 'border-primary bg-primary/10 text-primary font-semibold'
          : 'border-border bg-background text-muted-foreground hover:bg-muted/50'
      }`}
    >
      Strictly Professional
    </button>
  </div>
</div>
)}

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="pl-10"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isLoading}>
              {isLoading
                ? 'Please wait…'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Sign in'}
            </Button>
          </form>

          {mode === 'signin' && <div className="mt-3 text-right">
            <Button asChild variant="link" className="px-0"><Link to="/forgot-password">Forgot your password?</Link></Button>
          </div>}

          <div className="mt-6 text-center space-y-2">
            <button
              type="button"
              className="text-sm text-primary hover:underline"
              onClick={() => {
                setMode(mode === 'signup' ? 'signin' : 'signup');
                setError('');
                setNotice('');
              }}
            >
              {mode === 'signup' ? 'Already have an account? Sign in' : 'New here? Create an account'}
            </button>
            <Link to="/" className="text-sm text-muted-foreground hover:text-primary transition-colors block">
              ← Back to website
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LearnerAuth;
