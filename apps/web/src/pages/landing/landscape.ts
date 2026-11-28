export const GLYPHS = ["0", "1", "0", "1", "·", "=", "+", "✓", "→", "◦"] as const;

/** Deterministic PRNG (mulberry32) so the landscape is identical on every load and in tests. */
export function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Peak { at: number; height: number; width: number }

/** Smooth 1D value noise sampled at integer lattice points. */
function noise1d(random: () => number, points: number) {
  const lattice = Array.from({ length: points + 2 }, () => random() * 2 - 1);
  return (t: number) => {
    const x = Math.max(0, t) * points;
    const i = Math.floor(x);
    const f = x - i;
    const a = lattice[i] ?? 0;
    const b = lattice[i + 1] ?? 0;
    return a + (b - a) * (f * f * (3 - 2 * f));
  };
}

/** Returns ridge height (0 = bottom, 1 = top of the canvas) for x in 0..1. */
export function ridge(peaks: Peak[], seed: number, roughness: number) {
  const random = seeded(seed);
  const coarse = noise1d(random, 9);
  const fine = noise1d(random, 70);
  return (x: number) => {
    let height = 0;
    for (const peak of peaks) {
      const distance = Math.abs(x - peak.at) / peak.width;
      if (distance < 1) height = Math.max(height, peak.height * (1 - distance ** 1.15));
    }
    const jitter = coarse(x) * 0.035 + fine(x) * 0.012;
    return Math.max(0, height + jitter * roughness * (0.4 + height));
  };
}

export const FAR_RIDGE = ridge([{ at: 0.18, height: 0.32, width: 0.3 }, { at: 0.52, height: 0.38, width: 0.32 }, { at: 0.95, height: 0.42, width: 0.3 }], 11, 0.7);
export const NEAR_RIDGE = ridge([{ at: 0.42, height: 0.36, width: 0.22 }, { at: 0.74, height: 0.78, width: 0.3 }, { at: 0.98, height: 0.5, width: 0.22 }], 29, 1);

export interface GlyphCell { x: number; y: number; glyph: string; alpha: number }

/** Character cells that sit inside the near ridge, denser toward the right like a data overlay. */
export function glyphCells(width: number, height: number, cell: number, seed = 7): GlyphCell[] {
  const random = seeded(seed);
  const cells: GlyphCell[] = [];
  for (let y = cell / 2; y < height; y += cell) {
    for (let x = cell / 2; x < width; x += cell) {
      const top = height * (1 - NEAR_RIDGE(x / width));
      if (y < top + cell * 0.6) continue;
      const density = 0.15 + 0.75 * (x / width) ** 1.4;
      if (random() > density) continue;
      cells.push({ x, y, glyph: GLYPHS[Math.floor(random() * GLYPHS.length)] ?? "0", alpha: 0.2 + random() * 0.55 });
    }
  }
  return cells;
}
