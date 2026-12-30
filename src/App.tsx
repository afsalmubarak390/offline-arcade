import { useEffect, useState } from 'react';
import { AppProvider } from '@/core/context/AppContext';
import { isPlayRoute, parseHashRoute, subscribeToHashRoute } from '@/core/router';
import type { AppRoute } from '@/core/types';
import { AppShell } from '@/components/AppShell';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { FavouritesPage } from '@/pages/FavouritesPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { PlayPage } from '@/pages/PlayPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { StatsPage } from '@/pages/StatsPage';

function AppRoutes() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { name: 'home' }
  );

  useEffect(() => {
    return subscribeToHashRoute(setRoute);
  }, []);

  const hideNav = isPlayRoute(route);

  let page;
  switch (route.name) {
    case 'home':
      page = <HomePage />;
      break;
    case 'categories':
      page = <CategoriesPage selectedCategory={route.category} />;
      break;
    case 'favourites':
      page = <FavouritesPage />;
      break;
    case 'stats':
      page = <StatsPage />;
      break;
    case 'settings':
      page = <SettingsPage />;
      break;
    case 'play':
      page = <PlayPage key={route.slug} slug={route.slug} />;
      break;
    case 'not-found':
      page = <NotFoundPage hash={route.hash} />;
      break;
  }

  return (
    <AppShell route={route} hideNav={hideNav}>
      {page}
    </AppShell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
