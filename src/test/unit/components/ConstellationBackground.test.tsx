import { fireEvent, render, screen } from '@testing-library/react';
import ConstellationBackground from '../../../Components/ConstellationBackground';
import { writeLinks } from '../../../Components/constellationLinks';

type Frame = (state: unknown, delta: number) => void;

const fiber = vi.hoisted(() => ({
  size: { width: 1200, height: 800 },
  frame: undefined as unknown,
}));

vi.mock('@react-three/fiber', () => ({
  Canvas: ({ children, frameloop }: { children: React.ReactNode; frameloop: string }) => (
    <div data-testid="canvas" data-frameloop={frameloop}>
      {children}
    </div>
  ),
  useThree: (select: (state: { size: typeof fiber.size }) => unknown) =>
    select({ size: fiber.size }),
  useFrame: (callback: unknown) => {
    fiber.frame = callback;
  },
}));

vi.mock('../../../Components/constellationLinks', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../Components/constellationLinks')>();
  return { ...actual, writeLinks: vi.fn(actual.writeLinks) };
});

// Runs one animation frame and returns the stars and cursor it drew.
const drawFrame = (delta = 0.05) => {
  (fiber.frame as Frame)({}, delta);
  const [stars, cursor] = vi.mocked(writeLinks).mock.lastCall!;
  return { stars, cursor };
};

const movePointer = (clientX: number, clientY: number, pointerType = 'mouse') =>
  window.dispatchEvent(new PointerEvent('pointermove', { clientX, clientY, pointerType }));

describe('ConstellationBackground', () => {
  beforeEach(() => {
    fiber.size = { width: 1200, height: 800 };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      createRadialGradient: () => ({ addColorStop: vi.fn() }),
      fillRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    // React doesn't know the Three.js element names that Canvas normally handles.
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is hidden from assistive technology', () => {
    const { container } = render(<ConstellationBackground />);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('scales the number of stars with the viewport, up to a cap', () => {
    const { unmount } = render(<ConstellationBackground />);
    expect(drawFrame().stars).toHaveLength(80);
    unmount();

    fiber.size = { width: 3840, height: 2160 };
    render(<ConstellationBackground />);
    expect(drawFrame().stars).toHaveLength(110);
  });

  it('drifts slowly, without jumping after a long pause', () => {
    // Every star starts at 75% of the width and moves 3px per second.
    vi.spyOn(Math, 'random').mockReturnValue(0.75);
    render(<ConstellationBackground />);

    const before = drawFrame(0).stars[0];
    const after = drawFrame(60).stars[0];
    expect(after.x - before.x).toBeCloseTo(0.3);
    expect(after.y - before.y).toBeCloseTo(0.3);
  });

  it('follows the mouse, ignores touch, and resets when the pointer leaves', () => {
    // Every star starts in the center and stays there unless the cursor shifts it.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
    render(<ConstellationBackground />);
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 2;

    movePointer(centerX + 100, centerY - 50, 'touch');
    expect(drawFrame().cursor).toBeNull();

    movePointer(centerX + 100, centerY - 50);
    const { stars, cursor } = drawFrame();
    expect(cursor).toEqual({ x: 100, y: 50 });
    expect(stars[0].x).toBeLessThan(0);
    expect(stars[0].y).toBeLessThan(0);

    fireEvent(document.documentElement, new PointerEvent('pointerleave'));
    expect(drawFrame().cursor).toBeNull();
  });

  it('stays still and ignores the mouse with reduced motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        ({
          matches: query === '(prefers-reduced-motion: reduce)',
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    render(<ConstellationBackground />);
    expect(screen.getByTestId('canvas')).toHaveAttribute('data-frameloop', 'demand');

    const before = drawFrame().stars;
    movePointer(10, 10);
    const after = drawFrame();
    expect(after.stars).toEqual(before);
    expect(after.cursor).toBeNull();
  });
});
