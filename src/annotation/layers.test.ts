import assert from "node:assert/strict";
import { test } from "node:test";

import {
  layerVisible,
  layoutMarkers,
  moveLayer,
  removeLayer,
  renameLayer,
  setAllVisible,
  toggleLayer,
} from "./layers.ts";
import { DEFAULT_PEN, buildLayer, emptyDocument, type AnnotationDocument, type Layer } from "./model.ts";

const mark = (id: string, x: number, y: number): Layer =>
  buildLayer("arrow", [{ x: x - 0.1, y }, { x, y }], DEFAULT_PEN, id)!;
const doc = (...layers: Layer[]): AnnotationDocument => ({
  ...emptyDocument({ id: "v", width: 100, height: 100 }),
  layers,
});

test("rename trims, toggle flips, show-all sets every layer", () => {
  const d = doc(mark("a", 0.3, 0.3), mark("b", 0.7, 0.6));
  assert.equal(renameLayer(d, "a", "  tear 2 o'clock ").layers[0].label, "tear 2 o'clock");
  const hidden = toggleLayer(d, "b");
  assert.equal(layerVisible(hidden.layers[1]), false);
  assert.equal(layerVisible(toggleLayer(hidden, "b").layers[1]), true);
  assert.ok(setAllVisible(d, false).layers.every((l) => !layerVisible(l)));
  assert.ok(setAllVisible(setAllVisible(d, false), true).layers.every(layerVisible));
  assert.equal(renameLayer(d, "missing", "x"), d);
});

test("remove and move keep the rest in order; ends are no-ops", () => {
  const d = doc(mark("a", 0.3, 0.3), mark("b", 0.7, 0.6), mark("c", 0.5, 0.9));
  assert.deepEqual(removeLayer(d, "b").layers.map((l) => l.id), ["a", "c"]);
  assert.deepEqual(moveLayer(d, "c", "up").layers.map((l) => l.id), ["a", "c", "b"]);
  assert.deepEqual(moveLayer(d, "a", "down").layers.map((l) => l.id), ["b", "a", "c"]);
  assert.equal(moveLayer(d, "a", "up"), d);
  assert.equal(moveLayer(d, "c", "down"), d);
});

test("markers: numbered by position, sided by x, skipped when hidden, never overlapping", () => {
  const layers = [
    mark("a", 0.3, 0.5),
    mark("b", 0.35, 0.5),
    mark("c", 0.8, 0.2),
    { ...mark("d", 0.2, 0.2), visible: false },
  ];
  const m = layoutMarkers(layers);
  assert.deepEqual(m.map((x) => x.number), [1, 2, 3]);
  assert.deepEqual(m.map((x) => x.side), ["left", "left", "right"]);
  const left = m.filter((x) => x.side === "left").sort((p, q) => p.y - q.y);
  assert.ok(left[1].y - left[0].y >= 0.04);
  assert.ok(m.every((x) => x.y >= 0 && x.y <= 1));
  assert.deepEqual(layoutMarkers([]), []);
});

test("many marks on one side are squeezed inside the image height", () => {
  const layers = Array.from({ length: 30 }, (_, i) => mark(`m${i}`, 0.3, 0.5));
  const m = layoutMarkers(layers);
  assert.equal(m.length, 30);
  assert.ok(m.every((x) => x.y >= 0 && x.y <= 1));
});
