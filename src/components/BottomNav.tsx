import { BarChart3, Heart, Home, LayoutGrid, Settings } from 'lucide-react';
import { navigateTo } from '@/core/router';
import type { AppRoute } from '@/core/types';
import { BrandLogo } from './BrandLogo';

interface BottomNavProps {
  route: AppRoute;
  hideNav?: boolean;
}

type NavTabId = 'home' | 'categories' | 'favourites' | 'stats' | 'settings';

const NAV_ITEMS: ReadonlyArray<{
  id: NavTabId;
  label: string;
  href: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', href: '#/', icon: Home },
  { id: 'categories', label: 'Categories', href: '#/categories', icon: LayoutGrid },
  { id: 'favourites', label: 'Favourites', href: '#/favourites', icon: Heart },
  { id: 'stats', label: 'Statistics', href: '#/stats', icon: BarChart3 },
  { id: 'settings', label: 'Settings', href: '#/settings', icon: Settings },
];

export function BottomNav({ route, hideNav = false }: BottomNavProps) {
  if (hideNav) return null;

  const activeId: NavTabId | null =
    route.name === 'home' ||
    route.name === 'categories' ||
    route.name === 'favourites' ||
    route.name === 'stats' ||
    route.name === 'settings'
      ? route.name
      : null;

  const handleNavigate = (id: NavTabId) => {
    switch (id) {
      case 'home':
        navigateTo({ name: 'home' });
        break;
      case 'categories':
        navigateTo({ name: 'categories' });
        break;
      case 'favourites':
        navigateTo({ name: 'favourites' });
        break;
      case 'stats':
        navigateTo({ name: 'stats' });
        break;
      case 'settings':
        navigateTo({ name: 'settings' });
        break;
    }
  };

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-secondary/95 backdrop-blur-lg pb-safe lg:inset-y-0 lg:right-auto lg:w-56 lg:border-r lg:border-t-0 lg:pb-0"
    >
      {/* Desktop brand header inside side rail */}
      <div className="hidden px-4 pt-5 pb-4 lg:block">
        <a
          href="#/"
          onClick={(e) => {
            e.preventDefault();
            navigateTo({ name: 'home' });
          }}
          className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <BrandLogo compact showTagline={false} />
        </a>
        <p className="mt-2 px-0.5 text-[11px] font-medium text-muted">
          Play Anywhere. No Wi-Fi Needed.
        </p>
      </div>

      <ul className="mx-auto flex h-16 max-w-xl items-center justify-around px-1 lg:mx-0 lg:h-auto lg:flex-col lg:items-stretch lg:justify-start lg:gap-1 lg:px-3">
        {NAV_ITEMS.map(({ id, label, href, icon: Icon }) => {
          const isActive = activeId === id;
          return (
            <li key={id} className="flex-1 lg:flex-none">
              <a
                href={href}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavigate(id);
                }}
                className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:py-2.5 lg:text-sm ${
                  isActive
                    ? 'text-accent lg:bg-accent/15'
                    : 'text-muted hover:text-ink lg:hover:bg-elevated'
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors lg:h-auto lg:w-auto lg:rounded-none lg:bg-transparent ${
                    isActive ? 'bg-accent/15 lg:bg-transparent' : ''
                  }`}
                >
                  <Icon
                    className="h-5 w-5 shrink-0"
                    strokeWidth={isActive ? 2.4 : 2}
                    aria-hidden="true"
                  />
                </span>
                <span className="truncate">{label}</span>
              </a>
            </li>
          );
        })}
      </ul>

      <div className="hidden lg:mt-auto lg:block lg:px-4 lg:py-4">
        <div className="rounded-xl border border-border bg-primary/60 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
          <p className="font-semibold text-ink">100% Local &amp; Offline</p>
          <p>Zero ads. Zero tracking. Saved on your device.</p>
        </div>
      </div>
    </nav>
  );
}
