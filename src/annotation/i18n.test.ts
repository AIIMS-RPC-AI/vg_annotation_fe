import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
const en = JSON.parse(
  fs.readFileSync(
    new URL("../../public/locale/en.json", import.meta.url),
    "utf8",
  ),
) as Record<string, string>;

const sources = (dir: URL): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const url = new URL(e.name + (e.isDirectory() ? "/" : ""), dir);
    if (e.isDirectory()) return e.name === "svg" ? [] : sources(url);
    return /\.tsx$/.test(e.name) ? [fs.readFileSync(url, "utf8")] : [];
  });

test('every literal t("anno__...") key in the UI exists in en.json', () => {
  const used = new Set<string>();
  for (const src of sources(root)) {
    for (const m of src.matchAll(/\bt\(\s*"(anno__[a-z0-9_-]+)"/g))
      used.add(m[1]);
  }
  assert.ok(used.size > 40);
  assert.deepEqual(
    [...used].filter((k) => !(k in en) && !(`${k}_one` in en)),
    [],
  );
});

test("keys built from a template literal have every variant in en.json", () => {
  const variants: Record<string, string[]> = {
    anno__tool_: [
      "select",
      "pan",
      "freeform",
      "line",
      "arrow",
      "curve",
      "circle",
      "rectangle",
      "polygon",
      "text",
      "callout",
    ],
    anno__corner_: ["round", "sharp"],
    anno__stroke_: ["solid", "dashed", "sutured", "stapled"],
    anno__fill_: ["none", "hatch", "crosshatch", "lattice"],
    anno__group_: ["view", "draw", "text", "outline", "history"],
    anno__layout_: ["option"],
    anno__side_: ["od", "os", "right", "left"],
    anno__side_short_: ["right", "left"],
  };
  const text = sources(root).join("\n");
  for (const [prefix, names] of Object.entries(variants)) {
    assert.ok(text.includes(prefix), prefix);
    for (const n of names) assert.ok(`${prefix}${n}` in en, `${prefix}${n}`);
  }
  // Every `anno__<prefix>${...}` pattern in the source is one of the families checked above or in templates.test.ts.
  const families = new Set(
    [...text.matchAll(/`(anno__[a-z_]*)\$\{/g)].map((m) => m[1]),
  );
  const known = new Set([
    ...Object.keys(variants),
    "anno__view_",
    "anno__view_desc_",
    "anno__template_",
    "anno__area_",
    "anno__set_",
    "anno__stamp_",
    "anno__colour_",
  ]);
  assert.deepEqual(
    [...families].filter((f) => !known.has(f)),
    [],
  );
});
