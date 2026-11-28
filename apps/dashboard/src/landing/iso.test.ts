import { describe, expect, it } from "vitest";

import { D, FRONT, P, SIDE, TOP, boxCorners, frame, type Box } from "./iso";

const BOX: Box = { x: 0, y: 0, z: 0, w: 180, d: 100, h: 120 };

describe("isometric projection", () => {
  it("projects the three axes and places flat details on their face", () => {
    expect(P(0, 0, 0)).toEqual([465, 300]);
    expect(D(0, 0, 1)).toEqual([0, -1]);
    expect(D(1, 0, 0)[0]).toBeCloseTo(Math.cos(Math.PI / 6));
    expect(TOP(0, 0, 0)).toContain("matrix(");
    expect(FRONT(0, 0, 0)).toContain("0 1 465 300)");
    expect(SIDE(0, 0, 0)).toContain("0 1 465 300)");
  });

  it("frames every projected box corner with twelve percent margins", () => {
    const boxes = [BOX, { ...BOX, x: 220, z: 180 }];
    const [left, top, width, height] = frame(boxes).split(" ").map(Number) as [number, number, number, number];
    for (const box of boxes) {
      expect(boxCorners(box)).toHaveLength(8);
      for (const [x, y] of boxCorners(box)) {
        expect(x).toBeGreaterThan(left);
        expect(x).toBeLessThan(left + width);
        expect(y).toBeGreaterThan(top);
        expect(y).toBeLessThan(top + height);
      }
    }
  });

  it("rejects empty scenes and invalid dimensions at the boundary", () => {
    expect(() => frame([])).toThrow("A figure needs at least one box");
    expect(() => frame([{ ...BOX, h: -1 }])).toThrow("Box dimensions must be positive and finite");
    expect(() => frame([{ ...BOX, x: Number.NaN }])).toThrow("Box coordinates must be finite");
  });
});
