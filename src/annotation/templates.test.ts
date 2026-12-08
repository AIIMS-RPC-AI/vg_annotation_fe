import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

import { FILL_PATTERNS, PALETTE, STROKE_STYLES, UI_TOOLS } from "./model.ts";
import { SYMBOL_SETS } from "./symbolData.ts";
import { ANATOMY_VIEWS } from "./templateData.ts";
import {
  DEFAULT_TEMPLATE,
  defaultViewsOf,
  layoutOf,
  normalizeViews,
  orderViews,
  partnerOf,
  pickableTemplatesOf,
  setAllowedTemplates,
  TEMPLATE_IDS,
  templateOf,
  templatesByArea,
  toggleDefaultView,
  viewsOfTemplate,
  withTemplate,
} from "./templates.ts";

test("every view has its outline, an exact intrinsic size and unique id", () => {
  const ids = new Set<string>();
  for (const v of ANATOMY_VIEWS) {
    assert.ok(!ids.has(v.id), v.id);
    ids.add(v.id);
    const svg = fs.readFileSync(
      new URL(`./svg/${v.asset}`, import.meta.url),
      "utf8",
    );
    assert.match(svg, new RegExp(`viewBox="0 0 ${v.width} ${v.height}"`), v.id);
    assert.ok(!/<script|onload=|<foreignObject/i.test(svg), v.id);
  }
});

// Shipped before the full EMR sync: saved drawings are tied to these ids and sizes, so they must never change.
const SHIPPED_SIZES: Record<string, string> = {
  "external-eye-od": "1400x1000",
  "external-eye-os": "1400x1000",
  "anterior-segment-od": "1400x1000",
  "anterior-segment-os": "1400x1000",
  "angle-gonioscopy-od": "1400x1000",
  "angle-gonioscopy-os": "1400x1000",
  "angle-structures": "1400x1000",
  "cornea-od": "1200x1200",
  "cornea-os": "1200x1200",
  "lens-cross-section": "1400x1000",
  "lens-slit-section": "1400x1000",
  "lens-retroillumination-od": "1200x1200",
  "lens-retroillumination-os": "1200x1200",
  "retina-posterior-pole-od": "1200x1200",
  "retina-posterior-pole-os": "1200x1200",
  "retina-peripheral-od": "1200x1200",
  "retina-peripheral-os": "1200x1200",
  "optic-disc-od": "1200x1200",
  "optic-disc-os": "1200x1200",
  "oct-macula-bscan-od": "1600x1000",
  "oct-macula-bscan-os": "1600x1000",
  "oct-disc-bscan-od": "1600x1000",
  "oct-disc-bscan-os": "1600x1000",
  "oct-etdrs-grid-od": "1200x1200",
  "oct-etdrs-grid-os": "1200x1200",
  "ocular-motility-chart": "1400x1200",
  "skull-lateral-right": "1400x1000",
  "skull-lateral-left": "1400x1000",
  "skull-superior": "1000x1200",
  "brain-lateral-left": "1400x1000",
  "brain-lateral-right": "1400x1000",
  "brain-medial": "1400x1000",
  "brain-axial": "1200x1200",
  "spine-sagittal-neuro": "1000x2000",
  "spinal-cord-cross-section": "1200x1000",
  "brachial-plexus-right": "1400x1000",
  "head-front": "1000x1200",
  "head-back": "1000x1200",
  "head-vertex": "1000x1000",
  "head-right-side": "1000x1200",
  "head-left-side": "1000x1200",
  "whole-body-anterior": "800x1600",
  "whole-body-posterior": "800x1600",
  "whole-body-right-lateral": "800x1600",
  "whole-body-left-lateral": "800x1600",
};

test("the 45 originally shipped views keep their id and intrinsic size", () => {
  const now = new Map(
    ANATOMY_VIEWS.map((v) => [v.id, `${v.width}x${v.height}`]),
  );
  assert.equal(Object.keys(SHIPPED_SIZES).length, 45);
  for (const [id, size] of Object.entries(SHIPPED_SIZES))
    assert.equal(now.get(id), size, id);
});

test("the full EMR outline set is present", () => {
  assert.equal(ANATOMY_VIEWS.length, 226);
  assert.equal(TEMPLATE_IDS.length, 43);
});

test("the requested eye, neuro and whole-body templates are offered", () => {
  for (const t of [
    "eye-external",
    "anterior-segment",
    "cornea",
    "lens",
    "retina",
    "optic-disc",
    "oct",
    "ocular-motility",
    "skull-brain",
    "neuro-spine",
    "head-scalp",
    "whole-body",
  ]) {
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
      assert.ok(
        [
          "freeform",
          "line",
          "arrow",
          "callout",
          "curve",
          "circle",
          "polygon",
          "text",
        ].includes(p.tool),
        p.id,
      );
    }
  }
  assert.deepEqual(SYMBOL_SETS.map((s) => s.id).sort(), [
    "general-findings",
    "retina",
    "surgery",
  ]);
});

test("every label the UI looks up exists in the English locale", () => {
  const en = JSON.parse(
    fs.readFileSync(
      new URL("../../public/locale/en.json", import.meta.url),
      "utf8",
    ),
  ) as Record<string, string>;
  const keys = [
    ...UI_TOOLS.map((x) => `anno__tool_${x}`),
    ...STROKE_STYLES.map((x) => `anno__stroke_${x}`),
    ...FILL_PATTERNS.map((x) => `anno__fill_${x}`),
    ...PALETTE.map((c) => `anno__colour_${c.id}`),
    ...TEMPLATE_IDS.map((x) => `anno__template_${x}`),
    ...ANATOMY_VIEWS.map((v) => `anno__view_${v.id}`),
    ...SYMBOL_SETS.flatMap((s) => [
      `anno__set_${s.id}`,
      ...s.presets.map((p) => `anno__stamp_${p.id}`),
    ]),
  ];
  assert.deepEqual(
    keys.filter((k) => !(k in en)),
    [],
  );
});

test("the builder picker lists every template once, under a body area", () => {
  const flat = templatesByArea().flatMap((g) => g.templates);
  assert.equal(flat.length, 43);
  assert.deepEqual([...flat].sort(), [...TEMPLATE_IDS].sort());
  assert.equal(
    flat.reduce((n, id) => n + viewsOfTemplate(id).length, 0),
    226,
  );
});

test("changing the template resets default views to its first view", () => {
  const before = {
    anatomyTemplate: "retina",
    defaultViews: ["retina-posterior-pole-od", "retina-posterior-pole-os"],
    layout: 2,
  };
  const after = withTemplate(before, "cornea");
  assert.equal(after.anatomyTemplate, "cornea");
  assert.deepEqual(after.defaultViews, [viewsOfTemplate("cornea")[0].id]);
  assert.equal(after.layout, 2);
});

test("default views: stale, foreign or empty values fall back; ticking keeps template order and at least one", () => {
  const first = viewsOfTemplate("retina")[0].id;
  assert.deepEqual(defaultViewsOf({ anatomyTemplate: "retina" }), [first]);
  assert.deepEqual(
    defaultViewsOf({
      anatomyTemplate: "retina",
      defaultViews: ["nope", "cornea-od"],
    }),
    [first],
  );
  assert.deepEqual(
    defaultViewsOf({ anatomyTemplate: "gone", defaultViews: "x" }),
    [viewsOfTemplate(DEFAULT_TEMPLATE)[0].id],
  );
  const ids = viewsOfTemplate("retina").map((v) => v.id);
  const ticked = toggleDefaultView({ anatomyTemplate: "retina" }, ids[2]);
  assert.deepEqual(ticked.defaultViews, [ids[0], ids[2]]);
  const unticked = toggleDefaultView(ticked, ids[0]);
  assert.deepEqual(unticked.defaultViews, [ids[2]]);
  assert.deepEqual(toggleDefaultView(unticked, ids[2]).defaultViews, [ids[2]]);
  // A saved order survives; strangers and duplicates drop out.
  assert.deepEqual(normalizeViews("retina", [ids[3], "x", ids[1], ids[3]]), [
    ids[3],
    ids[1],
  ]);
});

test("default layout is 1 or 2, else 1", () => {
  assert.equal(layoutOf(undefined), 1);
  assert.equal(layoutOf({ layout: 2 }), 2);
  assert.equal(layoutOf({ layout: 3 }), 1);
  assert.equal(layoutOf({ layout: "2" }), 1);
});

test("the stamp list keeps every symbol: 28 findings, 11 retina, 24 surgery", () => {
  const counts = Object.fromEntries(
    SYMBOL_SETS.map((s) => [s.id, s.presets.length]),
  );
  assert.deepEqual(counts, { "general-findings": 28, retina: 11, surgery: 24 });
  const findings = SYMBOL_SETS[0].presets.map((p) => p.id);
  const at = findings.indexOf("finding-open-wound");
  assert.deepEqual(findings.slice(at + 1, at + 3), [
    "finding-bleeding",
    "finding-haematoma",
  ]);
});

test("stamp badges are short and unique; stoma stamps share one tool and differ by badge", () => {
  const all = SYMBOL_SETS.flatMap((s) => s.presets);
  assert.equal(all.length, 63);
  const badges = all.flatMap((p) => (p.badge ? [p.badge] : []));
  assert.equal(new Set(badges).size, badges.length);
  assert.ok(badges.every((b) => b.length <= 2));
  const order = SYMBOL_SETS[2].presets.map((p) => p.id);
  const at = order.indexOf("surgery-drain-site");
  assert.deepEqual(order.slice(at + 1, at + 4), [
    "surgery-drain-in-situ",
    "surgery-anastomosis",
    "surgery-colostomy",
  ]);
  assert.ok(!all.some((p) => p.id === "surgery-stoma"));
});

test("paired views: partner lookup and right/OD-first placement", () => {
  assert.deepEqual(partnerOf("retina-posterior-pole-od"), {
    id: "retina-posterior-pole-os",
    side: "right",
  });
  assert.deepEqual(partnerOf("hand-left-palmar"), {
    id: "hand-right-palmar",
    side: "left",
  });
  assert.equal(partnerOf("whole-body-anterior"), undefined);
  assert.equal(partnerOf("brachial-plexus-right"), undefined); // no left outline exists
  assert.deepEqual(
    orderViews([
      "whole-body-anterior",
      "cornea-os",
      "knee-left",
      "cornea-od",
      "knee-right",
    ]),
    [
      "cornea-od",
      "cornea-os",
      "knee-right",
      "knee-left",
      "whole-body-anterior",
    ],
  );
});

test("Add view offers the question's template plus the builder's allowed templates", () => {
  assert.deepEqual(pickableTemplatesOf({ anatomyTemplate: "retina" }), [
    "retina",
  ]);
  const both = setAllowedTemplates(
    { anatomyTemplate: "retina" },
    ["eye-external"],
    true,
  );
  assert.deepEqual([...pickableTemplatesOf(both)].sort(), [
    "eye-external",
    "retina",
  ]);
  assert.equal(
    pickableTemplatesOf({ ...both, allowedTemplates: ["eye-external", "gone"] })
      .length,
    2,
  );
  // The own template is always offered, even when "disallowed".
  assert.ok(
    pickableTemplatesOf(setAllowedTemplates(both, ["retina"], false)).includes(
      "retina",
    ),
  );
  // A whole area on, then off, leaves only the own template.
  const area = TEMPLATE_IDS.slice(0, 5);
  const allOn = setAllowedTemplates(both, area, true);
  assert.equal(
    pickableTemplatesOf(allOn).length,
    new Set([...area, "retina", "eye-external"]).size,
  );
  const off = setAllowedTemplates(
    setAllowedTemplates(allOn, area, false),
    ["eye-external"],
    false,
  );
  assert.deepEqual(pickableTemplatesOf(off), ["retina"]);
});

test("orderViews is stable: pairs then singles, each in first-seen order", () => {
  const ids = [
    "knee-left",
    "whole-body-anterior",
    "cornea-od",
    "knee-right",
    "cornea-os",
  ];
  assert.deepEqual(orderViews(ids), [
    "knee-right",
    "knee-left",
    "cornea-od",
    "cornea-os",
    "whole-body-anterior",
  ]);
  assert.deepEqual(orderViews(orderViews(ids)), orderViews(ids));
});
