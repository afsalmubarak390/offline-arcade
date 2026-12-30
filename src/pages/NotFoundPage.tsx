import { Compass, Home } from 'lucide-react';
import { navigateTo } from '@/core/router';

interface NotFoundPageProps {
  hash?: string;
}

export function NotFoundPage({ hash }: NotFoundPageProps) {
  return (
    <div className="oa-page-in flex min-h-[75dvh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-7 text-center oa-card-shadow">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/15 text-accent">
          <Compass className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-black tracking-tight text-ink">Page not found</h1>
        <p className="mt-1.5 text-sm text-muted">
          We couldn’t find that screen in the arcade.
        </p>
        {hash && (
          <p className="mt-2 truncate rounded-xl bg-primary px-3 py-1.5 font-mono text-[11px] text-muted">
            {hash}
          </p>
        )}
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            navigateTo({ name: 'home' });
          }}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-bold text-white transition-transform active:scale-95"
        >
          <Home className="h-4 w-4" aria-hidden="true" />
          <span>Back to Home</span>
        </a>
      </div>
    </div>
  );
}
