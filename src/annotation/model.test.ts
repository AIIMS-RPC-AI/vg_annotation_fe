import assert from "node:assert/strict";
import { test } from "node:test";

import {
  arrowHead,
  buildLayer,
  DEFAULT_PEN,
  emptyDocument,
  MAX_UNDO,
  parseAnnotation,
  pushHistory,
  serializeAnnotation,
  calloutLabel,
  extendPolygon,
  nextZoom,
  smoothPath,
  tickSegments,
  type Layer,
} from "./model.ts";

const view = { id: "retina-posterior-pole-od", width: 1200, height: 1200 };
const pen = { ...DEFAULT_PEN, label: "Retinal break" };

test("round-trips a document through its stored string", () => {
  const layer = buildLayer(
    "freeform",
    [
      { x: 0.2, y: 0.2 },
      { x: 0.4, y: 0.3 },
      { x: 0.3, y: 0.5 },
    ],
    { ...pen, fillPattern: "hatch" },
    "a",
  ) as Layer;
  const doc = { ...emptyDocument(view), layers: [layer] };
  assert.deepEqual(parseAnnotation(serializeAnnotation(doc)), doc);
});

test("rejects empty, malformed, wrong-version and out-of-range payloads", () => {
  const good = emptyDocument(view);
  assert.equal(parseAnnotation(undefined), null);
  assert.equal(parseAnnotation(""), null);
  assert.equal(parseAnnotation("{nope"), null);
  assert.equal(parseAnnotation(JSON.stringify({ ...good, schemaVersion: 1 })), null);
  assert.equal(
    parseAnnotation(JSON.stringify({ ...good, background: { imageId: "x", width: 0, height: 5 } })),
    null,
  );
  const bad = { ...good, layers: [{ id: "a", label: "", color: "#000", strokeWidth: 2, tool: "line", points: [{ x: 0, y: 0 }, { x: 2, y: 0 }] }] };
  assert.equal(parseAnnotation(JSON.stringify(bad)), null);
  assert.deepEqual(parseAnnotation(JSON.stringify(good)), good);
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
  assert.ok(l.points.length < 20);
  assert.deepEqual(l.points[l.points.length - 1], { x: 0.9, y: 0.5 });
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

test("a v2 payload written before visibility, callouts and curves still parses", () => {
  const old = {
    schemaVersion: 2,
    background: { imageId: "retina-posterior-pole-od", width: 1200, height: 1200 },
    layers: [
      { id: "1", label: "Retinal break", color: "#dc2626", strokeWidth: 3, tool: "freeform", closed: true, fillPattern: "hatch", points: [{ x: 0.1, y: 0.1 }, { x: 0.2, y: 0.1 }, { x: 0.2, y: 0.2 }] },
      { id: "2", label: "", color: "#dc2626", strokeWidth: 3, tool: "arrow", points: [{ x: 0.5, y: 0.5 }, { x: 0.4, y: 0.4 }] },
      { id: "3", label: "", color: "#dc2626", strokeWidth: 3, tool: "circle", center: { x: 0.5, y: 0.5 }, radiusX: 0.1, radiusY: 0.1 },
    ],
  };
  const doc = parseAnnotation(JSON.stringify(old));
  assert.ok(doc);
  assert.equal(doc.layers.length, 3);
  assert.equal(parseAnnotation(JSON.stringify({ ...old, layers: [{ ...old.layers[1], visible: "yes" }] })), null);
});

test("arrowHead barbs sit behind the tip", () => {
  const [a, b] = arrowHead({ x: 0, y: 0.5 }, { x: 1, y: 0.5 }, 1000, 1000);
  assert.ok(a.x < 1000 && b.x < 1000);
  assert.ok(a.y !== b.y);
});
