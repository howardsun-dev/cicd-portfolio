import { lazy, Suspense } from 'react';
import {
  CatchBoundary,
  Link,
  Outlet,
  createRootRoute,
  useRouterState,
} from '@tanstack/react-router';
import SiteNav from '../Components/SiteNav';

const ConstellationBackground = lazy(() => import('../Components/ConstellationBackground'));

// Decorative, so it loads after the first page and any failure leaves the plain background.
function Background() {
  const pageReady = useRouterState({ select: (state) => state.resolvedLocation !== undefined });
  if (!pageReady) return null;

  return (
    <CatchBoundary getResetKey={() => 'background'} errorComponent={() => null}>
      <Suspense fallback={null}>
        <ConstellationBackground />
      </Suspense>
    </CatchBoundary>
  );
}

export const Route = createRootRoute({
  notFoundComponent: () => (
    <main id="main-content" className="profile-container" tabIndex={-1}>
      <h1>Page not found</h1>
      <p className="bio">That link doesn't go anywhere.</p>
      <div className="social-links is-visible">
        <Link className="social-link" to="/">
          Go home
        </Link>
        <Link className="social-link" to="/project">
          View Projects
        </Link>
      </div>
    </main>
  ),
  component: () => {
    return (
      <>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Background />
        <SiteNav />
        <Outlet />
      </>
    );
  },
});
