# vg_annotation_fe

Draw on an anatomy diagram inside a CARE questionnaire (retinal tear on a fundus chart, scalp incision on a head diagram). A [care_fe](https://github.com/ohcnetwork/care_fe) plugin; separate build, never imports from `care_fe`.

## How it plugs in

Registers one question **group**, `vg_annotation_fe.anatomy_annotation`, through `registeredQuestionGroups`. The group has one ordinary `text` child (`annotation`); the drawing is a JSON string (schema v2: normalized coordinates plus a background with intrinsic size) stored as that child's answer by the stock questionnaire submit. No backend change. The builder picks the anatomy template, saved as `styling_metadata.anatomyTemplate` on the group question. The fill page and the response readback both render the canvas (readback adds a summary line and the stored JSON).

## Features (ported from the EMR annotator)

Tools: freehand, line, arrow, callout (text plus leader arrow), curve (smoothed, click points), circle/ellipse, polygon (click points, click the first point to close), text, pan; symbol stamps. Style: preset clinical palette plus custom picker, pen width, solid/dashed/sutured/stapled lines, hatch/crosshatch/lattice fills, text size. Numbered gutter markers with leader lines. Mark list: select (highlights on the canvas), rename the note, show/hide, show/hide all, reorder, delete. Undo/redo, zoom 50-300% with pan. Read-only readback shows the drawing plus the mark list.
Not ported: moving or reshaping an existing mark (EMR has none; its "lock" is a placeholder), layer lock, class labels, template favourites, print layout.

Payload stays schema v2; additions are optional (`visible`, tool `callout`/`curve`/`polygon`, stroke style `stapled`), so earlier stored drawings still parse.

## Develop

In care_fe dev mode (`npm run dev` / `portless`) the plugin is auto-discovered from `apps/*/src/manifest.tsx`; no `REACT_ENABLED_APPS` needed. Hard-reload after edits.
For a remote-style load: `npm run dev` here (preview on :5274), then host env
`REACT_ENABLED_APPS="ohcnetwork/vg_annotation_fe@localhost:5274/assets/remoteEntry.js"`.

```bash
npm test          # node --test over the pure logic
npm run typecheck
npm run build
```

## Layout

- `src/annotation/model.ts` payload, validation, geometry (pure)
- `src/annotation/templates.ts`, `templateData.ts`, `svg/` 45 outline views in 12 templates (ported from EMR, MIT)
- `src/annotation/symbolData.ts` retina, general-findings, surgery stamps (unreviewed clinical conventions)
- `src/annotation/AnnotationCanvas.tsx`, `LayerShape.tsx` SVG canvas
- `src/AnnotationInput.tsx`, `AnnotationBuilder.tsx` the group's fill and builder components

Not done: PNG snapshot as an encounter file (needs the file-upload token flow; the drawing is in the answer JSON).
