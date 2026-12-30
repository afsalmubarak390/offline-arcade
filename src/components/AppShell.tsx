import type { ReactNode } from 'react';
import type { AppRoute } from '@/core/types';
import { BottomNav } from './BottomNav';
import { ToastHost } from './Toast';
import { UpdateBanner } from './UpdateBanner';

interface AppShellProps {
  route: AppRoute;
  hideNav: boolean;
  children: ReactNode;
}

export function AppShell({ route, hideNav, children }: AppShellProps) {
  return (
    <div
      className={`min-h-[100dvh] bg-primary text-ink ${
        hideNav ? 'h-[100dvh] overflow-hidden' : ''
      }`}
    >
      <UpdateBanner compact={hideNav} />

      {hideNav ? (
        <div className="h-[100dvh] w-full">
          {children}
        </div>
      ) : (
        <main className="min-h-[100dvh] pb-24 lg:pb-8 lg:pl-56">
          {children}
        </main>
      )}

      <BottomNav route={route} hideNav={hideNav} />
      <ToastHost hideNav={hideNav} />
    </div>
  );
}
