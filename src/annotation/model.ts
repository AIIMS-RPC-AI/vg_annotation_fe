/**
 * Pure annotation model: the stored payload, its validation, and the geometry helpers
 * the canvas needs. No React, no DOM, so `node --test` covers it.
 *
 * Ported from the EMR annotation contract (MIT), reduced to five tools. Coordinates are
 * normalized to the background image: (0,0) top-left, (1,1) bottom-right, independent of
 * the rendered size. The background carries its intrinsic size so a different image can
 * never silently reinterpret the same points.
 */

/** v2 of the EMR contract: required `background` with intrinsic dimensions. */
export const ANNOTATION_SCHEMA_VERSION = 2 as const;

export const TOOLS = [
  "freeform",
  "line",
  "arrow",
  "callout",
  "curve",
  "circle",
  "polygon",
  "text",
] as const;
export type Tool = (typeof TOOLS)[number];

/** `pan` only scrolls a zoomed view; it never creates a layer. */
export const UI_TOOLS = ["pan", ...TOOLS] as const;
export type UiTool = (typeof UI_TOOLS)[number];

/** Tools whose marks are areas, so a fill pattern means something. */
export const FILLABLE_TOOLS: ReadonlySet<Tool> = new Set([
  "polygon",
  "circle",
  "freeform",
]);
/** Tools drawn by clicking successive points rather than dragging. */
export const CLICK_TOOLS: ReadonlySet<UiTool> = new Set(["polygon", "curve"]);

export const STROKE_STYLES = ["solid", "dashed", "sutured", "stapled"] as const;
export type StrokeStyle = (typeof STROKE_STYLES)[number];

export const FILL_PATTERNS = ["none", "hatch", "crosshatch", "lattice"] as const;
export type FillPattern = (typeof FILL_PATTERNS)[number];

export interface Point {
  x: number;
  y: number;
}

interface LayerCommon {
  id: string;
  /** The clinician's note for the mark, e.g. "horseshoe tear 2 o'clock". Editable in the list. */
  label: string;
  color: string;
  strokeWidth: number;
  /** Absent means visible; older v2 payloads never carried it. */
  visible?: boolean;
  strokeStyle?: StrokeStyle;
  fillPattern?: FillPattern;
}

export interface TextLayer extends LayerCommon {
  tool: "text";
  point: Point;
  text: string;
  fontSize: number;
}
export interface LineLayer extends LayerCommon {
  tool: "line" | "arrow";
  points: readonly [Point, Point];
}
/** Text at the tail (`points[0]`), arrowhead at `points[1]`. */
export interface CalloutLayer extends LayerCommon {
  tool: "callout";
  points: readonly [Point, Point];
  text: string;
  fontSize: number;
}
/** `closed` is kept for older payloads that stored closed shapes as freeform; `polygon` is always closed. */
export interface PathLayer extends LayerCommon {
  tool: "curve" | "polygon" | "freeform";
  points: readonly Point[];
  closed?: boolean;
}
export interface CircleLayer extends LayerCommon {
  tool: "circle";
  center: Point;
  radiusX: number;
  radiusY: number;
}
export type Layer = TextLayer | LineLayer | CalloutLayer | PathLayer | CircleLayer;

export interface AnnotationDocument {
  schemaVersion: typeof ANNOTATION_SCHEMA_VERSION;
  background: { imageId: string; width: number; height: number };
  layers: readonly Layer[];
}

/** One stamp: a tool plus the style it draws with. The canvas knows no clinical meaning. */
export interface SymbolPreset {
  id: string;
  label: string;
  tool: Tool;
  strokeStyle?: StrokeStyle;
  fillPattern?: FillPattern;
  colour?: string;
  width?: number;
}
export interface SymbolSet {
  id: string;
  label: string;
  presets: readonly SymbolPreset[];
}

export interface Pen {
  color: string;
  width: number;
  strokeStyle?: StrokeStyle;
  fillPattern?: FillPattern;
  fontSize: number;
  label: string;
}

/** Pen colours offered beside the custom picker (the retina-drawing convention plus neutrals). */
export const PALETTE = [
  { id: "red", hex: "#dc2626" },
  { id: "blue", hex: "#2563eb" },
  { id: "green", hex: "#15803d" },
  { id: "yellow", hex: "#ca8a04" },
  { id: "orange", hex: "#ea580c" },
  { id: "purple", hex: "#7c3aed" },
  { id: "brown", hex: "#78350f" },
  { id: "black", hex: "#111827" },
] as const;
export const PEN_WIDTHS = [1, 2, 3, 5, 8] as const;
export const FONT_SIZES = [18, 28, 40, 56] as const;
export const ZOOM_STEPS = [50, 75, 100, 150, 200, 300] as const;

export const DEFAULT_PEN: Pen = {
  color: "#dc2626",
  width: 3,
  fontSize: 28,
  label: "",
};
export const MAX_UNDO = 40;
export const DEFAULT_TEXT = "Text";
/** Below this normalized length a drag is treated as an accidental click. */
const MIN_DRAG = 0.01;
const DECIMATE = 0.004;

export function emptyDocument(view: {
  id: string;
  width: number;
  height: number;
}): AnnotationDocument {
  return {
    schemaVersion: ANNOTATION_SCHEMA_VERSION,
    background: { imageId: view.id, width: view.width, height: view.height },
    layers: [],
  };
}

export const clampUnit = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;

const round = (value: number): number => Math.round(value * 10000) / 10000;
const unit = (p: Point): Point => ({
  x: round(clampUnit(p.x)),
  y: round(clampUnit(p.y)),
});
export const distance = (a: Point, b: Point): number =>
  Math.hypot(a.x - b.x, a.y - b.y);

const pathLength = (points: readonly Point[]): number =>
  points.reduce((sum, p, i) => (i ? sum + distance(points[i - 1], p) : 0), 0);

/** Drop points closer than DECIMATE to their predecessor; always keep the last. */
export function simplifyPath(points: readonly Point[]): Point[] {
  const kept: Point[] = [];
  points.forEach((p, i) => {
    const last = kept[kept.length - 1];
    if (!last || distance(last, p) >= DECIMATE || i === points.length - 1) {
      kept.push(p);
    }
  });
  return kept;
}

/**
 * Click-built polygon: a click near the first point of a 3+ point draft closes it, a click on
 * an existing point is ignored, anything else adds a vertex (EMR `extendPolygonDraft`).
 */
export function extendPolygon(
  points: readonly Point[],
  p: Point,
): { action: "close" } | { action: "update"; points: Point[] } {
  if (points.length > 2 && distance(points[0], p) < 0.018) {
    return { action: "close" };
  }
  if (points.some((q) => distance(q, p) < 0.005)) {
    return { action: "update", points: [...points] };
  }
  return { action: "update", points: [...points, p] };
}

/**
 * Turn a finished gesture into a layer. Returns null for an accidental click (too short), so
 * the caller never stores an invisible mark. `text` feeds the text and callout tools.
 */
export function buildLayer(
  tool: Tool,
  gesture: readonly Point[],
  pen: Pen,
  id: string,
  text = "",
): Layer | null {
  const points = gesture.map(unit);
  if (!points.length) return null;
  const first = points[0];
  const last = points[points.length - 1];
  const content = text.trim() || DEFAULT_TEXT;
  const common = {
    id,
    label: tool === "text" || tool === "callout" ? content : pen.label,
    color: pen.color,
    strokeWidth: pen.width,
    ...(pen.strokeStyle && tool !== "text" ? { strokeStyle: pen.strokeStyle } : {}),
    ...(pen.fillPattern && pen.fillPattern !== "none" && FILLABLE_TOOLS.has(tool)
      ? { fillPattern: pen.fillPattern }
      : {}),
  };
  switch (tool) {
    case "text":
      return { ...common, tool, point: first, text: content, fontSize: pen.fontSize };
    case "line":
    case "arrow":
      return distance(first, last) < MIN_DRAG
        ? null
        : { ...common, tool, points: [first, last] };
    case "callout":
      return distance(first, last) < MIN_DRAG
        ? null
        : { ...common, tool, points: [first, last], text: content, fontSize: pen.fontSize };
    case "circle": {
      const radiusX = round(Math.abs(last.x - first.x) / 2);
      const radiusY = round(Math.abs(last.y - first.y) / 2);
      return radiusX < MIN_DRAG / 2 && radiusY < MIN_DRAG / 2
        ? null
        : {
            ...common,
            tool,
            center: unit({ x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }),
            radiusX,
            radiusY,
          };
    }
    case "freeform": {
      const path = simplifyPath(points);
      return path.length < 2 || pathLength(path) < MIN_DRAG
        ? null
        : { ...common, tool, points: path };
    }
    case "curve":
      return points.length < 2 || pathLength(points) < MIN_DRAG
        ? null
        : { ...common, tool, points };
    case "polygon":
      return points.length < 3 ? null : { ...common, tool, points };
  }
}

export function penFromPreset(preset: SymbolPreset, base: Pen): Pen {
  return {
    ...base,
    color: preset.colour ?? base.color,
    width: preset.width ?? base.width,
    strokeStyle: preset.strokeStyle,
    fillPattern: preset.fillPattern,
    label: preset.label,
  };
}

/** Newest-last history capped at MAX_UNDO; the caller pushes the document before a change. */
export function pushHistory<T>(past: readonly T[], entry: T): T[] {
  return [...past, entry].slice(-MAX_UNDO);
}

export function nextZoom(current: number, direction: "in" | "out"): number {
  const steps: readonly number[] = ZOOM_STEPS;
  return direction === "in"
    ? (steps.find((s) => s > current) ?? current)
    : ([...steps].reverse().find((s) => s < current) ?? current);
}

const isPositive = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v > 0;
const isUnit = (v: unknown): v is number =>
  typeof v === "number" && v >= 0 && v <= 1;
const isPoint = (v: unknown): v is Point =>
  !!v && typeof v === "object" && isUnit((v as Point).x) && isUnit((v as Point).y);
const isPoints = (v: unknown, min: number, max = Infinity): boolean =>
  Array.isArray(v) && v.length >= min && v.length <= max && v.every(isPoint);

function isLayer(value: unknown): value is Layer {
  if (!value || typeof value !== "object") return false;
  const l = value as Record<string, unknown>;
  if (
    typeof l.id !== "string" ||
    typeof l.label !== "string" ||
    typeof l.color !== "string" ||
    !isPositive(l.strokeWidth)
  )
    return false;
  if (l.visible !== undefined && typeof l.visible !== "boolean") return false;
  if (
    l.strokeStyle !== undefined &&
    !(STROKE_STYLES as readonly unknown[]).includes(l.strokeStyle)
  )
    return false;
  if (
    l.fillPattern !== undefined &&
    !(FILL_PATTERNS as readonly unknown[]).includes(l.fillPattern)
  )
    return false;
  switch (l.tool) {
    case "text":
      return isPoint(l.point) && typeof l.text === "string" && isPositive(l.fontSize);
    case "line":
    case "arrow":
      return isPoints(l.points, 2, 2);
    case "callout":
      return (
        isPoints(l.points, 2, 2) &&
        typeof l.text === "string" &&
        isPositive(l.fontSize)
      );
    case "freeform":
    case "curve":
      return isPoints(l.points, 2);
    case "polygon":
      return isPoints(l.points, 3);
    case "circle":
      return isPoint(l.center) && isUnit(l.radiusX) && isUnit(l.radiusY);
    default:
      return false;
  }
}

export const serializeAnnotation = (doc: AnnotationDocument): string =>
  JSON.stringify(doc);

/** Parse a stored answer. Anything that is not a valid v2 document is null, never a throw. */
export function parseAnnotation(
  raw: string | null | undefined,
): AnnotationDocument | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const doc = parsed as Partial<AnnotationDocument>;
  const bg = doc.background;
  if (
    doc.schemaVersion !== ANNOTATION_SCHEMA_VERSION ||
    !Array.isArray(doc.layers) ||
    !bg ||
    typeof bg.imageId !== "string" ||
    !isPositive(bg.width) ||
    !isPositive(bg.height) ||
    !doc.layers.every(isLayer)
  )
    return null;
  return doc as AnnotationDocument;
}

/** Arrowhead barbs at `to`, in image pixels, so the head keeps its shape on non-square images. */
export function arrowHead(
  from: Point,
  to: Point,
  width: number,
  height: number,
): [Point, Point] {
  const dx = (to.x - from.x) * width;
  const dy = (to.y - from.y) * height;
  const angle = Math.atan2(dy, dx);
  const size = Math.max(width, height) * 0.03;
  const barb = (delta: number): Point => ({
    x: to.x * width - size * Math.cos(angle + delta),
    y: to.y * height - size * Math.sin(angle + delta),
  });
  return [barb(0.45), barb(-0.45)];
}

export type Segment = [number, number, number, number];

const TICK_SPEC = {
  sutured: { step: 0.018, half: 0.011 },
  stapled: { step: 0.032, half: 0.012 },
} as const;

/**
 * Cross ticks along a path for the sutured style; the stapled style adds two short legs per
 * tick (a bracket). Segments are [x1,y1,x2,y2] in image pixels. `closed` joins last to first.
 */
export function tickSegments(
  points: readonly Point[],
  style: "sutured" | "stapled",
  closed: boolean,
  width: number,
  height: number,
): Segment[] {
  const path = closed && points.length ? [...points, points[0]] : points;
  const { step, half } = TICK_SPEC[style];
  const stepPx = Math.max(width, height) * step;
  const halfPx = Math.max(width, height) * half;
  const leg = Math.max(width, height) * 0.009;
  const out: Segment[] = [];
  let travelled = 0;
  let next = stepPx / 2;
  for (let i = 1; i < path.length && out.length < 600; i++) {
    const ax = path[i - 1].x * width;
    const ay = path[i - 1].y * height;
    const dx = path[i].x * width - ax;
    const dy = path[i].y * height - ay;
    const length = Math.hypot(dx, dy);
    for (; length > 0 && next <= travelled + length; next += stepPx) {
      const at = (next - travelled) / length;
      const ux = dx / length;
      const uy = dy / length;
      const cx = ax + dx * at;
      const cy = ay + dy * at;
      const px = cx - uy * halfPx;
      const py = cy + ux * halfPx;
      const qx = cx + uy * halfPx;
      const qy = cy - ux * halfPx;
      out.push([px, py, qx, qy]);
      if (style === "stapled") {
        out.push([px - ux * leg, py - uy * leg, px, py]);
        out.push([qx, qy, qx - ux * leg, qy - uy * leg]);
      }
    }
    travelled += length;
  }
  return out;
}

/** Smooth path through the points (Catmull-Rom as cubic Béziers), in image pixels. */
export function smoothPath(
  points: readonly Point[],
  width: number,
  height: number,
): string {
  const px = points.map((p) => ({ x: p.x * width, y: p.y * height }));
  if (px.length < 2) return "";
  let d = `M${px[0].x},${px[0].y}`;
  for (let i = 0; i < px.length - 1; i++) {
    const p0 = px[i - 1] ?? px[i];
    const p1 = px[i];
    const p2 = px[i + 1];
    const p3 = px[i + 2] ?? p2;
    d += ` C${p1.x + (p2.x - p0.x) / 6},${p1.y + (p2.y - p0.y) / 6} ${p2.x - (p3.x - p1.x) / 6},${p2.y - (p3.y - p1.y) / 6} ${p2.x},${p2.y}`;
  }
  return d;
}

/** Where a callout's text sits relative to its tail, away from the arrow (EMR placement rule). */
export function calloutLabel(
  layer: CalloutLayer,
  width: number,
  height: number,
): { x: number; y: number; anchor: "start" | "middle" | "end" } {
  const tx = layer.points[0].x * width;
  const ty = layer.points[0].y * height;
  const dx = layer.points[1].x * width - tx;
  const dy = layer.points[1].y * height - ty;
  const gap = 8 * (width / 1000);
  if (Math.abs(dx) >= Math.abs(dy) * 0.6) {
    return { x: dx >= 0 ? tx - gap : tx + gap, y: ty, anchor: dx >= 0 ? "end" : "start" };
  }
  return { x: tx, y: dy >= 0 ? ty - gap : ty + gap + layer.fontSize * (width / 1000), anchor: "middle" };
}
