import {
  CURSOR_LINK_DISTANCE,
  MAX_LINKS,
  STAR_LINK_DISTANCE,
  writeLinks,
} from '../../../Components/constellationLinks';

const buffers = () =>
  [new Float32Array(MAX_LINKS * 6), new Float32Array(MAX_LINKS * 8)] as const;

describe('writeLinks', () => {
  it('links only nearby stars when there is no cursor', () => {
    const [positions, colors] = buffers();
    const stars = [
      { x: 0, y: 0 },
      { x: STAR_LINK_DISTANCE / 2, y: 0 },
      { x: 1000, y: 0 },
    ];
    expect(writeLinks(stars, null, positions, colors)).toBe(1);
    expect([...positions.slice(0, 6)]).toEqual([0, 0, 0, STAR_LINK_DISTANCE / 2, 0, 0]);
  });

  it('links the cursor to stars in range, brighter when closer', () => {
    const [positions, colors] = buffers();
    const stars = [
      { x: 10, y: 0 },
      { x: -150, y: 0 },
      { x: CURSOR_LINK_DISTANCE, y: 0 },
    ];
    expect(writeLinks(stars, { x: 0, y: 0 }, positions, colors)).toBe(2);
    expect(colors[3]).toBeGreaterThan(colors[11]);
  });

  it('never writes past the buffers', () => {
    const [positions, colors] = buffers();
    const stars = Array.from({ length: 110 }, () => ({ x: 0, y: 0 }));
    expect(writeLinks(stars, { x: 0, y: 0 }, positions, colors)).toBe(MAX_LINKS);
  });
});
