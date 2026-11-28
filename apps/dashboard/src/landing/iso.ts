export type Point = readonly [number, number, number];
export type Box = Readonly<{ x: number; y: number; z: number; w: number; d: number; h: number }>;

const C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6), OX = 465, OY = 300;
const FRAME_MARGIN = 0.12;

export const P = (x: number, y: number, z: number) => [(x - y) * C + OX, (x + y) * S - z + OY] as const;
export const D = (x: number, y: number, z: number) => [(x - y) * C, (x + y) * S - z] as const;
export const plane = (O: Point, U: Point, V: Point) => {
  const o = P(...O), u = D(...U), v = D(...V);
  return `matrix(${u[0]} ${u[1]} ${v[0]} ${v[1]} ${o[0]} ${o[1]})`;
};
export const TOP = (x: number, y: number, z: number) => plane([x, y, z], [1, 0, 0], [0, 1, 0]);
export const FRONT = (x: number, y: number, z: number) => plane([x, y, z], [1, 0, 0], [0, 0, -1]);
export const SIDE = (x: number, y: number, z: number) => plane([x, y, z], [0, -1, 0], [0, 0, -1]);

export function boxCorners({ x, y, z, w, d, h }: Box) {
  if (![x, y, z].every(Number.isFinite)) throw new Error("Box coordinates must be finite");
  if (![w, d, h].every((value) => Number.isFinite(value) && value > 0)) {
    throw new Error("Box dimensions must be positive and finite");
  }
  return [x, x + w].flatMap((a) => [y, y + d].flatMap((b) => [z, z + h].map((c) => P(a, b, c))));
}

export function frame(boxes: readonly Box[]) {
  if (boxes.length === 0) throw new Error("A figure needs at least one box");
  const corners = boxes.flatMap(boxCorners);
  const xs = corners.map(([x]) => x), ys = corners.map(([, y]) => y);
  const left = Math.min(...xs), top = Math.min(...ys);
  const width = Math.max(...xs) - left, height = Math.max(...ys) - top;
  return [left - width * FRAME_MARGIN, top - height * FRAME_MARGIN,
    width * (1 + 2 * FRAME_MARGIN), height * (1 + 2 * FRAME_MARGIN)].join(" ");
}
