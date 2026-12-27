import { ShareProfileCard } from './ShareProfileCard';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, MessageCircle, Copy, Check} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { LearnerAvatar } from './LearnerAvatar';
import { whatsappInvite } from '@/lib/invite';

export type Card = { 
  id: string; 
  name: string; 
  avatar: string | null; 
  avatar_url: string | null; 
  town: string | null; 
  bio: string | null; 
  streak: number; 
  lessons: number; 
  calm: string | null; 
  is_me?: boolean; 
  is_friend?: boolean 
};

export function FriendsCircle({ userId }: { userId: string }) {
  const [friends, setFriends] = useState<Card[]>([]);
  const [me, setMe] = useState<{ id: string; show_publicly: boolean } | null>(null);
  const [activeTab, setActiveTab] = useState<'buddies' | 'invite'>('buddies');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase.rpc('my_friends').then(({ data }) => {
      const list = (data as unknown as Card[]) || [];
      setFriends(list.filter((f): f is Card => Boolean(f && f.id)));
    });
    supabase.from('profiles').select('id,show_publicly').eq('user_id', userId).maybeSingle().then(({ data }) => data && setMe(data));
  }, [userId]);

  const joinShowcase = async () => {
    await supabase.from('profiles').update({ show_publicly: true }).eq('user_id', userId);
    setMe((m) => m && { ...m, show_publicly: true });
  };

  const copyInviteLink = () => {
    if (!me) return;
    const url = `${window.location.origin}/login?ref=${me.id}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {me && <ShareProfileCard profileId={me.id} />}
      {/* Sleek, Dismissible Showcase Banner if not yet joined */}
      {me && !me.show_publicly && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 space-y-2">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs uppercase tracking-wider">
            <Users className="w-3.5 h-3.5" /> Friends of FinLit
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Showcase your progress on the About page alongside other learners across Zambia.
          </p>
          <div className="flex gap-2 pt-1">
            <Button size="sm" variant="default" className="rounded-full text-xs h-7 px-3" onClick={joinShowcase}>
              Show my profile
            </Button>
            <Link to="/account">
              <Button size="sm" variant="ghost" className="rounded-full text-xs h-7 px-3 text-muted-foreground">
                Edit profile
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Categorized Study Circle Card */}
      <div className="rounded-3xl border border-border bg-card p-5 shadow-soft space-y-4">
        {/* Header & Segmented Pill Switcher */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <h3 className="font-semibold text-sm text-foreground">Study Circle</h3>
          </div>

          <div className="flex items-center bg-muted/80 p-0.5 rounded-full border border-border/60 text-xs">
            <button
              onClick={() => setActiveTab('buddies')}
              className={`px-2.5 py-1 rounded-full font-medium transition-all ${
                activeTab === 'buddies'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Buddies ({friends.length})
            </button>
            <button
              onClick={() => setActiveTab('invite')}
              className={`px-2.5 py-1 rounded-full font-medium transition-all ${
                activeTab === 'invite'
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Invite
            </button>
          </div>
        </div>

        {/* Tab 1: Buddies List */}
        {activeTab === 'buddies' && (
          <div className="pt-1">
            {friends.length === 0 ? (
              <div className="text-center py-4 space-y-2">
                <p className="text-xs text-muted-foreground">
                  You haven’t connected with study buddies yet.
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveTab('invite')}
                  className="rounded-full text-xs h-7 px-3"
                >
                  Invite a friend
                </Button>
              </div>
            ) : (
              <ul className="space-y-3">
                {friends.map((f) => (
                  <li key={f.id}>
                    <Link to={`/u/${f.id}`} className="group flex items-center gap-3 min-w-0 hover:opacity-85 transition-opacity">
                      <LearnerAvatar profileId={f.id} url={f.avatar_url} emoji={f.avatar} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-xs text-foreground truncate group-hover:text-primary transition-colors">
                          {f.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          🪙 {f.streak}-day streak · {f.lessons} lessons{f.calm ? ` · ${f.calm}` : ''}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Tab 2: Categorized Invite Section */}
        {activeTab === 'invite' && (
          <div className="pt-1 space-y-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Learn together. Compare hot-seat decisions and keep each other accountable.
            </p>

            <div className="space-y-2">
              {me && (
                <a href={whatsappInvite(me.id)} target="_blank" rel="noreferrer" className="block">
                  <Button size="sm" className="rounded-full w-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs h-8">
                    <MessageCircle className="w-3.5 h-3.5 mr-1.5" />
                    Share via WhatsApp
                  </Button>
                </a>
              )}

              <Button
                size="sm"
                variant="outline"
                onClick={copyInviteLink}
                className="rounded-full w-full text-xs h-8 text-muted-foreground hover:text-foreground"
              >
                {copied ? <Check className="w-3.5 h-3.5 mr-1.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 mr-1.5" />}
                {copied ? 'Link Copied!' : 'Copy Direct Link'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
