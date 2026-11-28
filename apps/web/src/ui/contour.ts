//! Organic contour geometry, the brand's signature motif (from the logo).
//! Deterministic: the same seed always yields the same nested contour, so an
//! address grows a recognizable mark without inventing wallet brand logos.

/** FNV-1a: stable 32-bit hash. */
export function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Mulberry32 PRNG from a seed. */
function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pt = [number, number];

/** Closed Catmull-Rom spline through points, as cubic Bézier SVG path. */
function smoothClosed(pts: Pt[]): string {
  const n = pts.length;
  const p = (i: number) => pts[((i % n) + n) % n]!;
  let d = `M${p(0)[0].toFixed(2)},${p(0)[1].toFixed(2)}`;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return `${d}Z`;
}

/**
 * Nested contours in a 0..100 box, like rings of a topographic map: each inner
 * ring shrinks and drifts toward one side, the way the logo's rings do.
 */
export function contourPaths(seed: string, rings = 3): string[] {
  const rand = rng(hash(seed));
  const points = 6 + Math.floor(rand() * 2); // 6–7 lobes
  const radii = Array.from({ length: points }, () => 0.72 + rand() * 0.28);
  const phase = rand() * Math.PI * 2;
  const drift: Pt = [Math.cos(phase + Math.PI) * 9, Math.sin(phase + Math.PI) * 9];

  return Array.from({ length: rings }, (_, ring) => {
    const scale = 1 - ring * (0.62 / Math.max(1, rings - 1)) * 0.9;
    const cx = 50 + drift[0] * (ring / Math.max(1, rings - 1));
    const cy = 50 + drift[1] * (ring / Math.max(1, rings - 1));
    const pts: Pt[] = radii.map((r, i) => {
      const a = phase + (i / points) * Math.PI * 2;
      const rr = 44 * scale * (ring === 0 ? r : 0.5 + r * 0.5);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    });
    return smoothClosed(pts);
  });
}
