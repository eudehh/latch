import { useEffect, useRef } from "react";

import { FAR_RIDGE, GLYPHS, NEAR_RIDGE, glyphCells, seeded, type GlyphCell } from "./landscape";
import styles from "./HeroLandscape.module.css";

const CELL = 16;
const TWINKLE_MS = 160;
const TWINKLE_SHARE = 0.025;

/** Canvas colors come from the landing theme so the palette stays in CSS. */
function palette(element: HTMLElement) {
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim();
  return {
    far: read("--l-land-far"),
    snow: read("--l-land-snow"),
    rock: read("--l-land-rock"),
    shade: read("--l-land-shade"),
    haze: read("--l-land-haze"),
    hazeClear: read("--l-land-haze-clear"),
    glyph: read("--l-land-glyph"),
  };
}

function paintLandscape(context: CanvasRenderingContext2D, width: number, height: number, colors: ReturnType<typeof palette>) {
  context.clearRect(0, 0, width, height);

  context.beginPath();
  context.moveTo(0, height);
  for (let x = 0; x <= width; x += 2) context.lineTo(x, height * (1 - FAR_RIDGE(x / width)));
  context.lineTo(width, height);
  context.fillStyle = colors.far;
  context.fill();

  const body = context.createLinearGradient(0, height * 0.2, 0, height);
  body.addColorStop(0, colors.snow);
  body.addColorStop(1, colors.rock);
  context.beginPath();
  context.moveTo(0, height);
  for (let x = 0; x <= width; x += 2) context.lineTo(x, height * (1 - NEAR_RIDGE(x / width)));
  context.lineTo(width, height);
  context.fillStyle = body;
  context.fill();

  // Faces that slope down to the right sit in shadow: light comes from the upper left.
  context.fillStyle = colors.shade;
  for (let x = 0; x < width; x += 2) {
    const top = height * (1 - NEAR_RIDGE(x / width));
    const next = height * (1 - NEAR_RIDGE((x + 2) / width));
    if (next <= top) continue;
    context.globalAlpha = Math.min(0.4, (next - top) / 4);
    context.fillRect(x, top, 2, (height - top) * 0.45);
  }
  context.globalAlpha = 1;

  const haze = context.createLinearGradient(0, height * 0.55, 0, height);
  haze.addColorStop(0, colors.hazeClear);
  haze.addColorStop(1, colors.haze);
  context.fillStyle = haze;
  context.fillRect(0, 0, width, height);
}

function paintGlyphs(context: CanvasRenderingContext2D, cells: GlyphCell[], color: string) {
  context.fillStyle = color;
  for (const cell of cells) {
    context.globalAlpha = cell.alpha;
    context.fillText(cell.glyph, cell.x, cell.y);
  }
  context.globalAlpha = 1;
}

export function HeroLandscape() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const backdrop = document.createElement("canvas");
    const backdropContext = backdrop.getContext("2d");
    if (!backdropContext) return;
    const random = seeded(3);
    let cells: GlyphCell[] = [];
    let colors = palette(element);
    let timer: number | undefined;
    let visible = true;

    const render = () => {
      const ratio = window.devicePixelRatio || 1;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, element.width, element.height);
      context.drawImage(backdrop, 0, 0);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      paintGlyphs(context, cells, colors.glyph);
    };

    const layout = () => {
      const ratio = window.devicePixelRatio || 1;
      const { width, height } = element.getBoundingClientRect();
      if (width === 0 || height === 0) return;
      for (const target of [element, backdrop]) {
        target.width = Math.round(width * ratio);
        target.height = Math.round(height * ratio);
      }
      colors = palette(element);
      // Theme variables can be briefly empty while styles load; try again next frame.
      if (Object.values(colors).some((color) => color === "")) {
        requestAnimationFrame(layout);
        return;
      }
      backdropContext.setTransform(ratio, 0, 0, ratio, 0, 0);
      paintLandscape(backdropContext, width, height, colors);
      context.font = `${CELL * 0.62}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      cells = glyphCells(width, height, CELL);
      render();
    };

    const twinkle = () => {
      if (!visible) return;
      const swaps = Math.ceil(cells.length * TWINKLE_SHARE);
      for (let i = 0; i < swaps; i += 1) {
        const cell = cells[Math.floor(random() * cells.length)];
        if (cell) cell.glyph = GLYPHS[Math.floor(random() * GLYPHS.length)] ?? "0";
      }
      render();
    };

    const resize = new ResizeObserver(layout);
    resize.observe(element);
    const watch = new IntersectionObserver(([entry]) => { visible = entry?.isIntersecting ?? true; });
    watch.observe(element);
    if (!still) timer = window.setInterval(twinkle, TWINKLE_MS);

    return () => {
      resize.disconnect();
      watch.disconnect();
      window.clearInterval(timer);
    };
  }, []);

  return <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />;
}
