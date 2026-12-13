import { Link, Outlet, createRootRoute } from '@tanstack/react-router';
import SiteNav from '../Components/SiteNav';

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
        <SiteNav />
        <Outlet />
      </>
    );
  },
});
