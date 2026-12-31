import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TechStackPage from '../../../Components/TechStackPage';

vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

vi.mock('../../../Components/TechStackCube', () => ({
  default: () => <div data-testid="tech-stack-cube" />,
}));

let notify: IntersectionObserverCallback;
const observe = vi.fn();
const disconnect = vi.fn();

class FakeIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    notify = callback;
  }
  observe = observe;
  disconnect = disconnect;
}

const dot = (title: string) => screen.getByRole('button', { name: `Go to ${title}` });

const renderPage = async () => {
  const view = render(<TechStackPage />);
  await screen.findByTestId('tech-stack-cube');
  await waitFor(() => expect(observe).toHaveBeenCalledTimes(7));
  return view;
};

const reportSlide = (id: string, isIntersecting: boolean) =>
  act(() =>
    notify(
      [{ target: document.getElementById(id)!, isIntersecting } as unknown as IntersectionObserverEntry],
      {} as IntersectionObserver,
    ),
  );

describe('TechStackPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('IntersectionObserver', FakeIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('marks the dot for the slide in view', async () => {
    await renderPage();
    expect(dot('Languages')).toHaveAttribute('aria-current', 'true');

    reportSlide('backend', false);
    expect(dot('Languages')).toHaveAttribute('aria-current', 'true');

    reportSlide('backend', true);
    expect(dot('Backend & APIs')).toHaveAttribute('aria-current', 'true');
    expect(dot('Languages')).not.toHaveAttribute('aria-current');
  });

  it.each([
    { reducedMotion: false, behavior: 'smooth' },
    { reducedMotion: true, behavior: 'auto' },
  ])(
    'scrolls to the chosen slide ($behavior, reduced motion: $reducedMotion)',
    async ({ reducedMotion, behavior }) => {
      vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: reducedMotion } as MediaQueryList);
      const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');
      await renderPage();

      await userEvent.click(dot('Databases'));

      expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ behavior }));
      expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('databases'));
    },
  );

  it('stops observing slides when the page closes', async () => {
    const { unmount } = await renderPage();
    unmount();
    expect(disconnect).toHaveBeenCalledOnce();
  });
});
