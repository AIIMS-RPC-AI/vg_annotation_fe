import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import { UI_TOOLS, STROKE_STYLES, FILL_PATTERNS, PALETTE } from "./model.ts";
import { SYMBOL_SETS } from "./symbolData.ts";
import { ANATOMY_VIEWS } from "./templateData.ts";
import { DEFAULT_TEMPLATE, templateOf, TEMPLATE_IDS, viewsOfTemplate } from "./templates.ts";

test("every view has its outline, an exact intrinsic size and unique id", () => {
  const ids = new Set<string>();
  for (const v of ANATOMY_VIEWS) {
    assert.ok(!ids.has(v.id), v.id);
    ids.add(v.id);
    const svg = fs.readFileSync(new URL(`./svg/${v.asset}`, import.meta.url), "utf8");
    assert.match(svg, new RegExp(`viewBox="0 0 ${v.width} ${v.height}"`), v.id);
    assert.ok(!/<script|onload=|<foreignObject/i.test(svg), v.id);
  }
});

test("the requested eye, neuro and whole-body templates are offered", () => {
  for (const t of ["eye-external", "anterior-segment", "cornea", "lens", "retina", "optic-disc", "oct", "ocular-motility", "skull-brain", "neuro-spine", "head-scalp", "whole-body"]) {
    assert.ok(TEMPLATE_IDS.includes(t), t);
    assert.ok(viewsOfTemplate(t).length > 0, t);
  }
});

test("templateOf falls back to the default for unset or stale values", () => {
  assert.equal(templateOf(undefined), DEFAULT_TEMPLATE);
  assert.equal(templateOf({ anatomyTemplate: "gone" }), DEFAULT_TEMPLATE);
  assert.equal(templateOf({ anatomyTemplate: "retina" }), "retina");
});

test("symbol sets use only supported tools and unique preset ids", () => {
  const ids = new Set<string>();
  for (const set of SYMBOL_SETS) {
    for (const p of set.presets) {
      assert.ok(!ids.has(p.id), p.id);
      ids.add(p.id);
      assert.ok(["freeform", "line", "arrow", "callout", "curve", "circle", "polygon", "text"].includes(p.tool), p.id);
    }
  }
  assert.deepEqual(SYMBOL_SETS.map((s) => s.id).sort(), ["general-findings", "retina", "surgery"]);
});

test("every label the UI looks up exists in the English locale", () => {
  const en = JSON.parse(
    fs.readFileSync(new URL("../../public/locale/en.json", import.meta.url), "utf8"),
  ) as Record<string, string>;
  const keys = [
    ...UI_TOOLS.map((x) => `anno__tool_${x}`),
    ...STROKE_STYLES.map((x) => `anno__stroke_${x}`),
    ...FILL_PATTERNS.map((x) => `anno__fill_${x}`),
    ...PALETTE.map((c) => `anno__colour_${c.id}`),
    ...TEMPLATE_IDS.map((x) => `anno__template_${x}`),
    ...ANATOMY_VIEWS.map((v) => `anno__view_${v.id}`),
    ...SYMBOL_SETS.flatMap((s) => [`anno__set_${s.id}`, ...s.presets.map((p) => `anno__stamp_${p.id}`)]),
  ];
  assert.deepEqual(keys.filter((k) => !(k in en)), []);
});
