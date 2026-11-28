import { ComponentType, lazy, Suspense } from 'react';
import { Route, ScreenId, useNav } from './nav';
import { screenName } from './screens';
import { Page } from '../ui/TopBar';
import { EmptyState } from '../ui/kit';

/** Screens are registered here as they are built. Anything missing renders a tidy "Coming soon" card. */
const map: Partial<Record<ScreenId, ComponentType>> = {};
export function registerScreens(m: Partial<Record<ScreenId, ComponentType>>) {
  Object.assign(map, m);
}

function ComingSoon({ id }: { id: ScreenId }) {
  const nav = useNav();
  return (
    <Page title={screenName(id)} back={nav.state.stack.length > 1}>
      <EmptyState emoji="🧩" title={`${id} · ${screenName(id)}`} text="Coming soon" />
    </Page>
  );
}

export function ScreenComponent({ route }: { route: Route }) {
  const C = map[route.id];
  if (!C) return <ComingSoon id={route.id} />;
  return (
    <Suspense fallback={null}>
      <C />
    </Suspense>
  );
}
export { lazy };
