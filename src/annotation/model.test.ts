import assert from "node:assert/strict";
import { test } from "node:test";

import {
  arrowHead,
  buildLayer,
  DEFAULT_PEN,
  composeDocument,
  effectiveTool,
  emptyView,
  isDrawingTool,
  markCount,
  MAX_SVG_CHARS,
  MAX_UNDO,
  parseAnnotation,
  pushHistory,
  serializeAnnotation,
  calloutLabel,
  extendPolygon,
  clampZoom,
  nextZoom,
  smoothPath,
  tickSegments,
  buildFreeform,
  translateLayer,
  hitLayer,
  type Layer,
} from "./model.ts";

const view = { id: "retina-posterior-pole-od", width: 1200, height: 1200 };
const pen = { ...DEFAULT_PEN, label: "Retinal break" };

const poly = (id: string): Layer =>
  buildLayer("freeform", [{ x: 0.2, y: 0.2 }, { x: 0.4, y: 0.3 }, { x: 0.3, y: 0.5 }], { ...pen, fillPattern: "hatch" }, id) as Layer;
const eyeView = { id: "retina-posterior-pole-os", width: 1200, height: 1200 };

test("round-trips a multi-view document, each view keeping its own layers", () => {
  const doc = composeDocument(2, [
    { ...emptyView(view), layers: [poly("a")] },
    { ...emptyView(eyeView), layers: [] },
  ]);
  assert.ok(doc);
  assert.equal(doc.version, 3);
  const back = parseAnnotation(serializeAnnotation(doc));
  assert.deepEqual(back, doc);
  assert.deepEqual(back?.views.map((v) => v.layers.length), [1, 0]);
  assert.equal(markCount(doc), 1);
});

test("composeDocument clears the answer when no view has a mark", () => {
  assert.equal(composeDocument(1, [emptyView(view)]), null);
  assert.equal(composeDocument(1, []), null);
});

test("keeps the outline markup saved with a view; rejects non-markup or oversized outlines", () => {
  const bg = { ...emptyView(view).background, svg: '<svg viewBox="0 0 1200 1200"><circle r="5"/></svg>' };
  const raw = (svg: unknown) => JSON.stringify({ version: 3, layout: 1, views: [{ background: { ...bg, svg }, layers: [] }] });
  assert.equal(parseAnnotation(raw(bg.svg))?.views[0].background.svg, bg.svg);
  assert.equal(parseAnnotation(raw(42)), null);
  assert.equal(parseAnnotation(raw("not markup")), null);
  assert.equal(parseAnnotation(raw(`<svg>${"x".repeat(MAX_SVG_CHARS)}</svg>`)), null);
  // Older answers without a stored outline still parse.
  assert.ok(parseAnnotation(JSON.stringify({ version: 3, layout: 1, views: [emptyView(view)] })));
});

test("rejects empty, malformed, old-version and out-of-range payloads", () => {
  const good = { version: 3, layout: 1, views: [emptyView(view)] };
  assert.equal(parseAnnotation(undefined), null);
  assert.equal(parseAnnotation(""), null);
  assert.equal(parseAnnotation("{nope"), null);
  assert.deepEqual(parseAnnotation(JSON.stringify(good)), good);
  assert.equal(parseAnnotation(JSON.stringify({ ...good, version: 2 })), null);
  assert.equal(parseAnnotation(JSON.stringify({ ...good, layout: 3 })), null);
  assert.equal(parseAnnotation(JSON.stringify({ ...good, views: [] })), null);
  assert.equal(parseAnnotation(JSON.stringify({ ...good, views: [emptyView(view), emptyView(view)] })), null);
  assert.equal(
    parseAnnotation(JSON.stringify({ ...good, views: [{ background: { imageId: "x", width: 0, height: 5 }, layers: [] }] })),
    null,
  );
  // v2 shape (single background + layers at the top) is not read.
  assert.equal(parseAnnotation(JSON.stringify({ schemaVersion: 2, background: good.views[0].background, layers: [] })), null);
  const bad = { id: "a", label: "", color: "#000", strokeWidth: 2, tool: "line", points: [{ x: 0, y: 0 }, { x: 2, y: 0 }] };
  assert.equal(parseAnnotation(JSON.stringify({ ...good, views: [{ ...good.views[0], layers: [bad] }] })), null);
});

test("lock turns every tool into pan, so no gesture can draw", () => {
  assert.equal(effectiveTool("freeform", true), "pan");
  assert.equal(effectiveTool("rectangle", true), "pan");
  assert.equal(effectiveTool("freeform", false), "freeform");
  assert.equal(isDrawingTool(effectiveTool("polygon", true)), false);
  assert.equal(isDrawingTool("select"), false);
  assert.equal(isDrawingTool("pan"), false);
  assert.equal(isDrawingTool("callout"), true);
});

test("rectangle needs width and height; sharp corner is stored, round is the default", () => {
  const a = { x: 0.2, y: 0.2 };
  assert.equal(buildLayer("rectangle", [a, { x: 0.2, y: 0.6 }], pen, "r"), null);
  const round = buildLayer("rectangle", [a, { x: 0.6, y: 0.6 }], pen, "r");
  assert.ok(round && round.tool === "rectangle");
  assert.equal(round.corner, undefined);
  const sharp = buildLayer("rectangle", [a, { x: 0.6, y: 0.6 }], { ...pen, corner: "sharp", fillPattern: "hatch" }, "r");
  assert.ok(sharp);
  assert.equal(sharp.corner, "sharp");
  assert.equal(sharp.fillPattern, "hatch");
  assert.equal(buildLayer("text", [a], { ...pen, corner: "sharp" }, "t")?.corner, undefined);
  const doc = composeDocument(1, [{ ...emptyView(view), layers: [sharp] }]);
  assert.deepEqual(parseAnnotation(serializeAnnotation(doc!)), doc);
  assert.equal(parseAnnotation(JSON.stringify({ version: 3, layout: 1, views: [{ ...emptyView(view), layers: [{ ...sharp, corner: "bevel" }] }] })), null);
});

test("buildLayer ignores accidental clicks and blank text", () => {
  const p = { x: 0.5, y: 0.5 };
  assert.equal(buildLayer("line", [p, p], pen, "a"), null);
  assert.equal(buildLayer("arrow", [p, { x: 0.501, y: 0.5 }], pen, "a"), null);
  assert.equal(buildLayer("freeform", [p], pen, "a"), null);
  assert.equal(buildLayer("circle", [p, p], pen, "a"), null);
  assert.equal(buildLayer("callout", [p, p], pen, "a"), null);
  assert.equal(buildLayer("curve", [p, p], pen, "a"), null);
  assert.equal(buildLayer("polygon", [p, { x: 0.6, y: 0.6 }], pen, "a"), null);
  assert.equal(buildLayer("text", [], pen, "a", "tear"), null);
});

test("buildLayer clamps points into the unit square and trims text", () => {
  const text = buildLayer("text", [{ x: 1.4, y: -2 }], pen, "t", "  tear  ");
  assert.ok(text && text.tool === "text");
  assert.deepEqual(text.point, { x: 1, y: 0 });
  assert.equal(text.text, "tear");
});

test("circle is the ellipse bounded by the drag", () => {
  const c = buildLayer("circle", [{ x: 0.2, y: 0.2 }, { x: 0.6, y: 0.4 }], pen, "c");
  assert.ok(c && c.tool === "circle");
  assert.deepEqual(c.center, { x: 0.4, y: 0.3 });
  assert.equal(c.radiusX, 0.2);
  assert.equal(c.radiusY, 0.1);
});

test("freeform decimates dense input and keeps the final point", () => {
  const gesture = Array.from({ length: 200 }, (_, i) => ({ x: 0.1 + i * 0.0001, y: 0.5 }));
  gesture.push({ x: 0.9, y: 0.5 });
  const l = buildLayer("freeform", gesture, pen, "f");
  assert.ok(l && l.tool === "freeform");
  assert.ok(l.strokes[0].length < 20);
  assert.deepEqual(l.strokes[0][l.strokes[0].length - 1], { x: 0.9, y: 0.5 });
});

test("undo history is capped", () => {
  let past: number[] = [];
  for (let i = 0; i < MAX_UNDO + 10; i++) past = pushHistory(past, i);
  assert.equal(past.length, MAX_UNDO);
  assert.equal(past[past.length - 1], MAX_UNDO + 9);
});

test("tickSegments spaces ticks evenly across segment joints; staples add legs", () => {
  const path = [{ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 0.5, y: 0.5 }];
  const sutured = tickSegments(path, "sutured", false, 1000, 1000);
  assert.equal(sutured.length, Math.floor((1000 - 1000 * 0.009) / (1000 * 0.018)) + 1);
  assert.equal(tickSegments(path, "stapled", false, 1000, 1000).length % 3, 0);
  assert.deepEqual(tickSegments([{ x: 0, y: 0 }], "sutured", false, 1000, 1000), []);
  const closed = tickSegments([{ x: 0.1, y: 0.1 }, { x: 0.5, y: 0.1 }, { x: 0.3, y: 0.5 }], "sutured", true, 1000, 1000);
  const open = tickSegments([{ x: 0.1, y: 0.1 }, { x: 0.5, y: 0.1 }, { x: 0.3, y: 0.5 }], "sutured", false, 1000, 1000);
  assert.ok(closed.length > open.length);
});

test("callout keeps its text and a font size; label defaults to the text", () => {
  const c = buildLayer("callout", [{ x: 0.2, y: 0.2 }, { x: 0.5, y: 0.4 }], pen, "c", " horseshoe tear ");
  assert.ok(c && c.tool === "callout");
  assert.equal(c.text, "horseshoe tear");
  assert.equal(c.label, "horseshoe tear");
  assert.equal(c.fontSize, pen.fontSize);
  assert.equal(calloutLabel(c, 1000, 1000).anchor, "end");
});

test("text without content falls back to the default word", () => {
  const t = buildLayer("text", [{ x: 0.5, y: 0.5 }], pen, "t", "  ");
  assert.ok(t && t.tool === "text");
  assert.equal(t.text, "Text");
});

test("curve and polygon keep every clicked point; fill only on fillable tools", () => {
  const pts = [{ x: 0.1, y: 0.1 }, { x: 0.3, y: 0.2 }, { x: 0.2, y: 0.4 }];
  const filled = { ...pen, fillPattern: "lattice" as const };
  const poly = buildLayer("polygon", pts, filled, "p");
  assert.ok(poly && poly.tool === "polygon" && poly.points.length === 3);
  assert.equal(poly.fillPattern, "lattice");
  const curve = buildLayer("curve", pts, filled, "c");
  assert.ok(curve && curve.tool === "curve");
  assert.equal(curve.fillPattern, undefined);
  assert.equal(buildLayer("line", pts, filled, "l")?.fillPattern, undefined);
  assert.equal(buildLayer("polygon", pts, { ...pen, fillPattern: "none" }, "p")?.fillPattern, undefined);
});

test("extendPolygon closes near the first point and ignores repeats", () => {
  const pts = [{ x: 0.1, y: 0.1 }, { x: 0.4, y: 0.1 }, { x: 0.3, y: 0.4 }];
  assert.deepEqual(extendPolygon(pts, { x: 0.105, y: 0.1 }), { action: "close" });
  assert.deepEqual(extendPolygon(pts.slice(0, 2), { x: 0.105, y: 0.1 }), { action: "update", points: pts.slice(0, 2) });
  assert.deepEqual(extendPolygon(pts, { x: 0.4, y: 0.1 }), { action: "update", points: pts });
  assert.equal((extendPolygon(pts, { x: 0.8, y: 0.8 }) as { points: unknown[] }).points.length, 4);
});

test("smoothPath passes through every point", () => {
  const d = smoothPath([{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }, { x: 1, y: 0 }], 100, 100);
  assert.match(d, /^M0,0 C/);
  assert.match(d, /50,50/);
  assert.match(d, /100,0$/);
  assert.equal(smoothPath([{ x: 0, y: 0 }], 100, 100), "");
});

test("nextZoom steps through the fixed ladder and stops at the ends", () => {
  assert.equal(nextZoom(100, "in"), 150);
  assert.equal(nextZoom(100, "out"), 75);
  assert.equal(nextZoom(300, "in"), 300);
  assert.equal(nextZoom(50, "out"), 50);
});

test("optional layer fields (visibility, fill colour) are validated", () => {
  const layer = { ...poly("p"), fillColor: "#2563eb" };
  const mk = (l: unknown) => JSON.stringify({ version: 3, layout: 1, views: [{ ...emptyView(view), layers: [l] }] });
  assert.ok(parseAnnotation(mk(layer)));
  assert.equal(parseAnnotation(mk({ ...layer, visible: "yes" })), null);
  assert.equal(parseAnnotation(mk({ ...layer, fillColor: 3 })), null);
});

test("arrowHead barbs sit behind the tip", () => {
  const [a, b] = arrowHead({ x: 0, y: 0.5 }, { x: 1, y: 0.5 }, 1000, 1000);
  assert.ok(a.x < 1000 && b.x < 1000);
  assert.ok(a.y !== b.y);
});

test("pinch / Ctrl+scroll zoom is clamped to the button range and rounded", () => {
  assert.equal(clampZoom(10), 50);
  assert.equal(clampZoom(999), 300);
  assert.equal(clampZoom(123.6), 124);
});

const P = (x: number, y: number) => ({ x, y });
const kinds: Record<string, Layer> = {
  freeform: buildLayer("freeform", [P(0.2, 0.2), P(0.3, 0.25), P(0.4, 0.2)], pen, "a")!,
  line: buildLayer("line", [P(0.2, 0.2), P(0.4, 0.4)], pen, "a")!,
  arrow: buildLayer("arrow", [P(0.2, 0.2), P(0.4, 0.4)], pen, "a")!,
  callout: buildLayer("callout", [P(0.2, 0.2), P(0.4, 0.4)], pen, "a", "n")!,
  curve: buildLayer("curve", [P(0.2, 0.2), P(0.3, 0.4), P(0.4, 0.2)], pen, "a")!,
  polygon: buildLayer("polygon", [P(0.2, 0.2), P(0.4, 0.2), P(0.3, 0.4)], pen, "a")!,
  rectangle: buildLayer("rectangle", [P(0.2, 0.2), P(0.4, 0.4)], pen, "a")!,
  circle: buildLayer("circle", [P(0.2, 0.2), P(0.4, 0.4)], pen, "a")!,
  text: buildLayer("text", [P(0.2, 0.2)], pen, "a", "Hi")!,
};

test("translateLayer moves every layer kind and keeps style", () => {
  for (const [name, layer] of Object.entries(kinds)) {
    const moved = translateLayer(layer, 0.1, 0.2);
    assert.equal(moved.id, layer.id, name);
    assert.equal(moved.color, layer.color, name);
    assert.equal(moved.label, layer.label, name);
    if (moved.tool === "circle" && layer.tool === "circle") {
      assert.deepEqual(moved.center, P(0.4, 0.5));
      assert.equal(moved.radiusX, layer.radiusX);
    } else if (moved.tool === "text" && layer.tool === "text") {
      assert.deepEqual(moved.point, P(0.3, 0.4));
    } else if (moved.tool === "freeform") {
      assert.deepEqual(moved.strokes[0][0], P(0.3, 0.4));
    } else if ("points" in moved && "points" in layer) {
      assert.deepEqual(moved.points[0], P(0.3, 0.4));
      assert.equal(moved.points.length, layer.points.length);
    }
  }
});

test("translateLayer clamps the whole mark inside 0..1 without distorting it", () => {
  const rect = kinds.rectangle as Extract<Layer, { tool: "rectangle" }>;
  const moved = translateLayer(rect, -0.5, 0.9) as typeof rect;
  assert.deepEqual(moved.points, [P(0, 0.8), P(0.2, 1)]);
  const circle = translateLayer(kinds.circle, 2, 0) as Extract<Layer, { tool: "circle" }>;
  assert.equal(circle.center.x + circle.radiusX, 1);
  assert.equal(translateLayer(kinds.line, 0, 0), kinds.line);
  assert.equal(translateLayer(translateLayer(kinds.line, -1, 0), -1, 0).tool, "line");
});

test("hitLayer returns the topmost visible mark under the point", () => {
  const under = { ...kinds.rectangle, id: "under" } as Layer;
  const top = { ...kinds.rectangle, id: "top" } as Layer;
  assert.equal(hitLayer([under, top], P(0.3, 0.3), 0.01), "top");
  assert.equal(hitLayer([under, { ...top, visible: false }], P(0.3, 0.3), 0.01), "under");
  assert.equal(hitLayer([under], P(0.8, 0.8), 0.01), null);
  assert.equal(hitLayer([], P(0.3, 0.3), 0.01), null);
});

test("hitLayer uses segment distance for lines, the fill for polygons, the ellipse for circles", () => {
  assert.equal(hitLayer([kinds.line], P(0.3, 0.31), 0.02), "a");
  assert.equal(hitLayer([kinds.line], P(0.4, 0.2), 0.02), null);
  assert.equal(hitLayer([kinds.polygon], P(0.3, 0.27), 0.005), "a");
  assert.equal(hitLayer([kinds.circle], P(0.3, 0.3), 0.005), "a");
  assert.equal(hitLayer([kinds.circle], P(0.2, 0.2), 0.005), null);
  assert.equal(hitLayer([kinds.text], P(0.21, 0.19), 0.01), "a");
});

const twoStrokes = () =>
  buildFreeform(
    [
      [P(0.1, 0.1), P(0.2, 0.1)],
      [P(0.5, 0.5), P(0.6, 0.7)],
      [P(0.3, 0.3), P(0.3, 0.3)], // a dot: dropped
    ],
    pen,
    "m",
  )!;

test("buildFreeform keeps every deliberate stroke as one mark", () => {
  const l = twoStrokes();
  assert.ok(l.tool === "freeform");
  assert.equal(l.strokes.length, 2);
  assert.equal(buildFreeform([[P(0.3, 0.3)]], pen, "x"), null);
  assert.equal(buildFreeform([], pen, "x"), null);
});

test("multi-stroke freeform serializes, parses back and rejects empty strokes", () => {
  const l = twoStrokes();
  const doc = composeDocument(1, [{ ...emptyView(view), layers: [l] }])!;
  assert.deepEqual(parseAnnotation(serializeAnnotation(doc)), doc);
  const bad = JSON.parse(serializeAnnotation(doc));
  bad.views[0].layers[0].strokes = [];
  assert.equal(parseAnnotation(JSON.stringify(bad)), null);
  bad.views[0].layers[0].strokes = [[{ x: 0.1, y: 0.1 }]];
  assert.equal(parseAnnotation(JSON.stringify(bad)), null);
});

test("multi-stroke freeform: translate moves all strokes and clamps by the whole bbox; hit tests any stroke", () => {
  const l = twoStrokes();
  const moved = translateLayer(l, -1, 0) as Extract<Layer, { tool: "freeform" }>;
  assert.deepEqual(moved.strokes[0][0], P(0, 0.1));
  assert.deepEqual(moved.strokes[1][0], P(0.4, 0.5));
  const right = translateLayer(l, 1, 0) as typeof moved;
  assert.equal(right.strokes[1][1].x, 1);
  assert.equal(hitLayer([l], P(0.55, 0.6), 0.02), "m");
  assert.equal(hitLayer([l], P(0.15, 0.1), 0.01), "m");
  assert.equal(hitLayer([l], P(0.4, 0.2), 0.01), null);
});
