// Guards the brief's rule: text stays legible on glass regardless of what's behind it.
// Reads the real tokens and tests against the DARKEST atmosphere color, the worst case.

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const css = readFileSync(join(import.meta.dirname, "tokens.css"), "utf8");
const root = css.slice(0, css.indexOf("@media")); // base :root only

type RGBA = [number, number, number, number];

function token(name: string): RGBA {
  const m = new RegExp(`--${name}:\\s*([^;]+);`).exec(root);
  if (!m) throw new Error(`token --${name} not found`);
  let v = m[1]!.trim();
  const ref = /^var\(--([\w-]+)\)$/.exec(v);
  if (ref) return token(ref[1]!);
  if (v.startsWith("#")) {
    v = v.slice(1);
    return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16)).concat(1) as RGBA;
  }
  const rgb = /rgb\((\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\)/.exec(v);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Number(rgb[4])];
  throw new Error(`unparsed color for --${name}: ${v}`);
}

const over = (top: RGBA, bottom: RGBA): RGBA => {
  const a = top[3];
  return [0, 1, 2].map((i) => top[i]! * a + bottom[i]! * (1 - a)).concat(1) as RGBA;
};

const luminance = ([r, g, b]: RGBA) => {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

const ratio = (a: RGBA, b: RGBA) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

// Worst case behind the glass: the darkest atmosphere tone.
const backdrop = token("mist");
const surfaces = {
  "surface-1 (panel)": over(token("surface-1"), backdrop),
  "surface-2 on surface-1 (row)": over(token("surface-2"), over(token("surface-1"), backdrop)),
  "surface-3 (floating)": over(token("surface-3"), backdrop),
  "state wash on panel": over(token("emergency-wash"), over(token("surface-1"), backdrop)),
};

describe("text contrast on glass (WCAG AA, worst-case backdrop)", () => {
  const text = ["text-primary", "text-secondary", "text-tertiary", "protected-ink", "pending-ink", "emergency-ink"];
  for (const [surfaceName, bg] of Object.entries(surfaces)) {
    for (const t of text) {
      it(`${t} on ${surfaceName} ≥ 4.5:1`, () => {
        expect(ratio(token(t), bg)).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it("inverse text on the primary (ink) button ≥ 4.5:1", () => {
    expect(ratio(token("text-inverse"), token("surface-ink"))).toBeGreaterThanOrEqual(4.5);
  });

  it("protected/emergency marks reach 3:1 as non-text UI on panels", () => {
    // Pending (#C39A50) is brand-pinned and cannot: it is used only as a fill, and
    // pending icons/strokes use --pending-ink, which the text checks above cover.
    for (const c of ["protected", "emergency"]) {
      expect(ratio(token(c), surfaces["surface-1 (panel)"])).toBeGreaterThanOrEqual(3);
    }
  });
});
