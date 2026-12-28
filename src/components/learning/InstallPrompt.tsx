import { Download, Share } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useInstall, isIOS } from '@/lib/pwa';

export function InstallPrompt() {
  const { evt, installed, install } = useInstall();

  if (installed) return null;

  return (
    <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4">
      <div className="font-semibold text-foreground">Get the FinLit app</div>
      <p className="text-sm text-muted-foreground mt-1">
        Install it on your phone for faster lessons and one-tap access every day.
      </p>
      {evt ? (
        <Button size="sm" className="mt-3" onClick={install}>
          <Download className="w-4 h-4 mr-1" />Install app
        </Button>
      ) : isIOS() ? (
        <p className="text-sm mt-3 flex flex-wrap items-center gap-1 text-foreground">
          Tap <Share className="w-4 h-4" /> Share, then “Add to Home Screen”.
        </p>
      ) : (
        <p className="text-sm mt-3 text-foreground">
          Open your browser menu (⋮) and tap “Install app” or “Add to Home screen”.
        </p>
      )}
    </div>
  );
}
