#!/usr/bin/env node
// Regenerates src/annotation/templateData.ts, src/annotation/svg/ and the English labels from the EMR
// anatomy recipes (MIT). Usage: node scripts/sync-emr-anatomy.mjs [--emr <EMR repo>] [--careui <careui checkout>]
// EMR path also from $EMR_REPO; default ../../../../EMR (a sibling of the workspace). Deterministic; safe to rerun.
// Saved drawings are tied to each outline's intrinsic size, so an id that exists already must keep its
// asset, width, height and SVG bytes: any difference aborts instead of overwriting.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const emr = path.resolve(root, opt("--emr") ?? process.env.EMR_REPO ?? "../../../../EMR");
const careui = opt("--careui") && path.resolve(opt("--careui"));

// Template (group) label and body area, in picker order. Existing 12 groups first, then the rest by area.
const AREAS = {
  eye: "Eye",
  head: "Head and neck",
  brain: "Brain and spine",
  chest: "Chest and abdomen",
  pelvis: "Pelvis and reproductive",
  limbs: "Limbs, joints and skeleton",
  body: "Whole body, burns and wounds",
  child: "Paediatric and neonatal",
  anaes: "Anaesthesia",
};
const GROUPS = [
  // existing 12, original order
  ["eye-external", "External eye", "eye"], ["anterior-segment", "Anterior segment", "eye"],
  ["cornea", "Cornea", "eye"], ["lens", "Lens", "eye"], ["retina", "Retina (fundus)", "eye"],
  ["optic-disc", "Optic disc", "eye"], ["oct", "OCT", "eye"], ["ocular-motility", "Ocular motility", "eye"],
  ["skull-brain", "Skull and brain", "brain"], ["neuro-spine", "Neuro and spine", "brain"],
  ["head-scalp", "Head and scalp", "head"], ["whole-body", "Whole body", "body"],
  // new
  ["globe-orbit", "Globe and orbit", "eye"],
  ["face", "Face", "head"], ["neck", "Neck", "head"], ["ent", "ENT", "head"],
  ["ent-head-neck", "ENT head and neck", "head"], ["dental-oral", "Dental and oral", "head"],
  ["endocrine-neck", "Endocrine neck", "head"],
  ["neurological", "Neurological", "brain"], ["back", "Back", "brain"],
  ["thorax", "Thorax", "chest"], ["cardiothoracic", "Cardiothoracic", "chest"], ["vascular", "Vascular", "chest"],
  ["organs", "Organs", "chest"], ["abdomen", "Abdomen", "chest"], ["gi-tract", "GI tract", "chest"],
  ["pelvis", "Pelvis", "pelvis"], ["genital-perineal", "Genital and perineal", "pelvis"],
  ["gynaecology", "Gynaecology", "pelvis"], ["obstetric", "Obstetric", "pelvis"],
  ["upper-limbs", "Upper limbs", "limbs"], ["hands", "Hands", "limbs"], ["lower-limbs", "Lower limbs", "limbs"],
  ["feet", "Feet", "limbs"], ["bony-joints", "Bony joints", "limbs"], ["skeleton", "Skeleton", "limbs"],
  ["burns", "Burns", "body"], ["wound-procedure", "Wound and procedure", "body"],
  ["paediatric", "Paediatric", "child"], ["paediatric-surgery", "Paediatric surgery", "child"],
  ["neonatal", "Neonatal", "child"],
  ["anaesthesia", "Anaesthesia", "anaes"],
];

// The recipe files are plain typed data; strip the types and evaluate each one (no TS toolchain needed).
const recipeDir = path.join(emr, "packages/emr-controller/src/recipes/anatomy");
const recipes = [];
for (const file of fs.readdirSync(recipeDir).filter((f) => f.endsWith(".recipes.ts")).sort()) {
  const src = fs.readFileSync(path.join(recipeDir, file), "utf8");
  const name = src.match(/export const (\w+_RECIPES)/)[1];
  const js = src
    .replace(/^import type .*$/gm, "")
    .replace(/export const (\w+_RECIPES): [^=]+=/, "const $1 =")
    .replace(/ as const/g, "");
  recipes.push(...new Function(`${js}\nreturn ${name};`)());
}

const known = new Set(GROUPS.map(([g]) => g));
const usedGroups = new Set(recipes.map((r) => r.group));
const missing = [...usedGroups].filter((g) => !known.has(g));
if (missing.length) throw new Error(`Add label/area for new EMR groups in GROUPS: ${missing.join(", ")}`);
const skipped = recipes.filter((r) => r.provenance?.reviewStatus !== "unreviewed" || !r.asset.endsWith(".svg"));
if (skipped.length) throw new Error(`Unexpected recipes (not unreviewed .svg outlines): ${skipped.map((r) => r.id)}`);
const ids = recipes.map((r) => r.id);
if (new Set(ids).size !== ids.length) throw new Error("Duplicate recipe ids in EMR");

const dataFile = path.join(root, "src/annotation/templateData.ts");
const svgRoot = path.join(root, "src/annotation/svg");
const old = new Map(
  fs.existsSync(dataFile) ? (await import(pathToFileURL(dataFile).href)).ANATOMY_VIEWS.map((v) => [v.id, v]) : [],
);
const emrSvg = (r) => path.join(emr, "packages/emr-controller/assets/anatomy", r.asset);

const order = (g) => GROUPS.findIndex(([id]) => id === g);
const views = recipes
  .map((r, i) => ({ r, i }))
  .sort((a, b) => order(a.r.group) - order(b.r.group) || a.i - b.i)
  .map(({ r }) => {
    const prev = old.get(r.id);
    if (prev) {
      for (const k of ["group", "asset", "width", "height"]) {
        if (prev[k] !== r[k]) throw new Error(`BREAKING: ${r.id} ${k} ${prev[k]} -> ${r[k]}`);
      }
      const dest = path.join(svgRoot, prev.asset);
      if (fs.readFileSync(dest, "utf8") !== fs.readFileSync(emrSvg(r), "utf8")) {
        throw new Error(`BREAKING: ${r.id} SVG geometry differs from the shipped outline`);
      }
    }
    return { id: r.id, group: r.group, label: r.label, asset: r.asset, width: r.width, height: r.height, description: r.description };
  });
const dropped = [...old.keys()].filter((id) => !ids.includes(id));
if (dropped.length) throw new Error(`BREAKING: ids no longer in EMR: ${dropped}`);

const HEADER = `// Generated by scripts/sync-emr-anatomy.mjs from the EMR anatomy recipes (MIT). Outline views only; geometry lives in ./svg/<asset>.
// Do not edit by hand: saved marks are tied to each outline's intrinsic size. All views are unreviewed clinical schematics.
export interface AnatomyView {
  id: string;
  group: string;
  label: string;
  asset: string;
  width: number;
  height: number;
  description: string;
}

export const ANATOMY_VIEWS: readonly AnatomyView[] = `;
const dataTs = `${HEADER}${JSON.stringify(views, null, 2)};\n`;

const copySvgs = (to) => {
  for (const r of recipes) {
    const dest = path.join(to, r.asset);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(emrSvg(r), dest);
  }
};

fs.writeFileSync(dataFile, dataTs);
copySvgs(svgRoot);

// Body-area table for the builder picker (area id per template, areas in AREAS order).
const usedAreas = Object.keys(AREAS).filter((a) => GROUPS.some(([g, , ga]) => ga === a && usedGroups.has(g)));
const areasTs = `// Generated by scripts/sync-emr-anatomy.mjs. Do not edit by hand. Area names are the \`anno__area_<id>\` locale keys.
export const AREA_ORDER: readonly string[] = ${JSON.stringify(usedAreas)};

export const TEMPLATE_AREA: Readonly<Record<string, string>> = ${JSON.stringify(
    Object.fromEntries(GROUPS.filter(([g]) => usedGroups.has(g)).map(([g, , a]) => [g, a])),
    null,
    2,
  )};
`;
fs.writeFileSync(path.join(root, "src/annotation/templateAreas.ts"), areasTs);

// English labels for the plugin: add the missing template and view keys, keep everything else as is.
const enFile = path.join(root, "public/locale/en.json");
const en = JSON.parse(fs.readFileSync(enFile, "utf8"));
const adds = Object.fromEntries([
  ...GROUPS.map(([g, label]) => [`anno__template_${g}`, label]),
  ...Object.entries(AREAS).map(([a, label]) => [`anno__area_${a}`, label]),
  ...views.map((v) => [`anno__view_${v.id}`, v.label]),
].filter(([k]) => !(k in en)));
const lastTemplate = Object.keys(en).filter((k) => k.startsWith("anno__template_")).pop();
const merged = {};
for (const [k, v] of Object.entries(en)) {
  merged[k] = v;
  if (k === lastTemplate) Object.assign(merged, Object.fromEntries(Object.entries(adds).filter(([a]) => a.startsWith("anno__template_") || a.startsWith("anno__area_"))));
}
Object.assign(merged, Object.fromEntries(Object.entries(adds).filter(([a]) => a.startsWith("anno__view_"))));
fs.writeFileSync(enFile, `${JSON.stringify(merged, null, 2)}\n`);

if (careui) {
  const dir = path.join(careui, "src/components/templates/anatomy-annotation");
  // careui is prettier-formatted; the plugin's file is raw JSON-style.
  fs.writeFileSync(path.join(dir, "templateData.ts"), dataTs);
  fs.writeFileSync(path.join(dir, "templateAreas.ts"), areasTs);
  copySvgs(path.join(dir, "svg"));
  const used = GROUPS.filter(([g]) => usedGroups.has(g));
  const block = `// <generated:templates> scripts/sync-emr-anatomy.mjs (in vg_annotation_fe) rewrites this block
export const TEMPLATE_LABEL: Record<string, string> = {
${used.map(([g, l]) => `  ${JSON.stringify(g)}: ${JSON.stringify(l)},`).join("\n")}
};

/** Body-area heading for each area id in templateAreas.ts. */
export const AREA_LABEL: Record<string, string> = {
${usedAreas.map((a) => `  ${JSON.stringify(a)}: ${JSON.stringify(AREAS[a])},`).join("\n")}
};
// </generated:templates>`;
  const labels = path.join(dir, "labels.ts");
  fs.writeFileSync(
    labels,
    fs.readFileSync(labels, "utf8").replace(
      /(\/\/ <generated:templates>[\s\S]*?\/\/ <\/generated:templates>|export const TEMPLATE_LABEL[^]*?\n};)/,
      () => block,
    ),
  );
  execFileSync("npx", ["prettier", "--write", path.join(dir, "templateData.ts"), path.join(dir, "templateAreas.ts"), labels], { cwd: careui, stdio: "ignore" });
}

const count = new Map();
for (const v of views) count.set(v.group, (count.get(v.group) ?? 0) + 1);
console.log(`${views.length} views, ${count.size} groups (${old.size} views were present)`);
for (const [g, n] of count) console.log(`  ${g}: ${n}`);
