import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="h-full min-h-[50vh] flex items-center justify-center text-muted-foreground gap-3">
      <Loader2 className="animate-spin" size={20} /> {label}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="h-full min-h-[50vh] flex flex-col items-center justify-center gap-4 text-center p-6">
      <AlertCircle className="text-red-400" size={32} />
      <div>
        <p className="font-semibold">Couldn&apos;t load this page</p>
        <p className="text-sm text-muted-foreground mt-1">{message}</p>
      </div>
      {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
    </div>
  );
}
