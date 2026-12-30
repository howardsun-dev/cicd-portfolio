import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { CURSOR_LINK_DISTANCE, MAX_LINKS, writeLinks, type Point } from './constellationLinks';

const MAX_STARS = 110;
const PIXELS_PER_STAR = 12000;
const EDGE_MARGIN = 40;

const wrap = (value: number, size: number) => THREE.MathUtils.euclideanModulo(value, size);

function createStarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(255, 255, 255, 1)');
    glow.addColorStop(0.4, 'rgba(255, 255, 255, 0.8)');
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 32, 32);
  }
  return new THREE.CanvasTexture(canvas);
}

function dynamicGeometry(vertices: number) {
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(vertices * 3), 3);
  // White rgba, so the material supplies the color and each vertex only varies its alpha.
  const color = new THREE.BufferAttribute(new Float32Array(vertices * 4).fill(1), 4);
  geometry.setAttribute('position', position.setUsage(THREE.DynamicDrawUsage));
  geometry.setAttribute('color', color.setUsage(THREE.DynamicDrawUsage));
  return geometry;
}

// The orthographic camera at zoom 1 makes one world unit equal one CSS pixel.
function Stars({ reducedMotion }: { reducedMotion: boolean }) {
  const size = useThree((state) => state.size);
  const cursorRef = useRef<Point | null>(null);
  const shiftRef = useRef<Point>({ x: 0, y: 0 });
  const timeRef = useRef(0);

  const seeds = useMemo(
    () =>
      Array.from({ length: MAX_STARS }, () => ({
        x: Math.random(),
        y: Math.random(),
        speedX: (Math.random() - 0.5) * 12,
        speedY: (Math.random() - 0.5) * 12,
        depth: 0.3 + Math.random() * 0.7,
      })),
    [],
  );
  const starGeometry = useMemo(() => dynamicGeometry(MAX_STARS), []);
  const linkGeometry = useMemo(() => dynamicGeometry(MAX_LINKS * 2), []);
  const texture = useMemo(createStarTexture, []);

  useEffect(
    () => () => {
      starGeometry.dispose();
      linkGeometry.dispose();
      texture.dispose();
    },
    [starGeometry, linkGeometry, texture],
  );

  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      cursorRef.current = {
        x: event.clientX - window.innerWidth / 2,
        y: window.innerHeight / 2 - event.clientY,
      };
    };
    const onLeave = () => {
      cursorRef.current = null;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      cursorRef.current = null;
    };
  }, [reducedMotion]);

  useFrame((_, delta) => {
    const cursor = cursorRef.current;
    const shift = shiftRef.current;
    if (!reducedMotion) {
      // Clamped so stars don't jump when a background tab resumes.
      const step = Math.min(delta, 0.1);
      timeRef.current += step;
      shift.x = THREE.MathUtils.damp(shift.x, cursor ? cursor.x * -0.03 : 0, 3, step);
      shift.y = THREE.MathUtils.damp(shift.y, cursor ? cursor.y * -0.03 : 0, 3, step);
    }

    const width = size.width + EDGE_MARGIN * 2;
    const height = size.height + EDGE_MARGIN * 2;
    const count = Math.min(MAX_STARS, Math.round((size.width * size.height) / PIXELS_PER_STAR));
    const starPositions = starGeometry.attributes.position;
    const starColors = starGeometry.attributes.color;

    const stars = seeds.slice(0, count).map((seed, i) => {
      const x =
        wrap(seed.x * width + seed.speedX * timeRef.current, width) - width / 2 + shift.x * seed.depth;
      const y =
        wrap(seed.y * height + seed.speedY * timeRef.current, height) -
        height / 2 +
        shift.y * seed.depth;
      const nearness = cursor
        ? Math.max(0, 1 - Math.hypot(cursor.x - x, cursor.y - y) / CURSOR_LINK_DISTANCE)
        : 0;
      const glow = Math.min(1, 0.35 + seed.depth * 0.35 + nearness);
      starPositions.setXYZ(i, x, y, 0);
      starColors.setW(i, glow);
      return { x, y };
    });
    starGeometry.setDrawRange(0, count);

    const linkPositions = linkGeometry.attributes.position;
    const linkColors = linkGeometry.attributes.color;
    const links = writeLinks(
      stars,
      cursor,
      linkPositions.array as Float32Array,
      linkColors.array as Float32Array,
    );
    linkGeometry.setDrawRange(0, links * 2);

    for (const attribute of [starPositions, starColors, linkPositions, linkColors]) {
      attribute.needsUpdate = true;
    }
  });

  return (
    <>
      <lineSegments geometry={linkGeometry} frustumCulled={false}>
        <lineBasicMaterial
          color="#c4b5fd"
          vertexColors
          transparent
          opacity={0.8}
          depthTest={false}
          toneMapped={false}
        />
      </lineSegments>
      <points geometry={starGeometry} frustumCulled={false}>
        <pointsMaterial
          color="#7dd3fc"
          map={texture}
          size={5}
          sizeAttenuation={false}
          vertexColors
          transparent
          depthTest={false}
          toneMapped={false}
        />
      </points>
    </>
  );
}

export default function ConstellationBackground() {
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');

  return (
    <div className="constellation-background" aria-hidden="true">
      <Canvas
        orthographic
        camera={{ position: [0, 0, 10], zoom: 1 }}
        dpr={[1, 1.5]}
        frameloop={reducedMotion ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      >
        <Stars reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
