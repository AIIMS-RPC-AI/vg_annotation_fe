# vg_annotation_fe

Draw on an anatomy diagram inside a CARE questionnaire (retinal tear on a fundus chart, scalp incision on a head diagram). A [care_fe](https://github.com/ohcnetwork/care_fe) plugin; separate build, never imports from `care_fe`.

## How it plugs in

Registers one question **group**, `vg_annotation_fe.anatomy_annotation`, through `registeredQuestionGroups`. The group has one ordinary `text` child (`annotation`); the drawing is a JSON string (schema **v3**) stored as that child's answer by the stock questionnaire submit. No backend change.

**Builder** (saved in the group question's `styling_metadata`): `anatomyTemplate` (picked from a list grouped by body area), `defaultViews` (which of that template's views start enabled; changing the template resets it to the first view; at least one stays ticked) and `layout` (default 1-up or 2-up). Unset or stale values fall back to the first template, its first view and 1-up.

**Fill**: an "N views" button opens a numbered list of the views; a 1 | N toggle shows the active view or all views (two per row, one on narrow cards). **Add view** (+) is a searchable picker of all 226 outlines grouped by body area and template; a paired view (OD/OS, right/left) gets a quick-add button beside it. Each image has a remove button, disabled while it has marks or is the only view. One shared toolbar sits right above the **active** view and acts on it (tap or focus a view to activate it); below 480px it becomes the compact phone bar. Undo, redo, zoom and the mark list are per view, and the mark list names its view. Edit mode opens on the builder default (single view unless set); read mode opens on all views, each with its own mark list. A full-screen button uses the native Fullscreen API, with a fixed overlay where it fails.

Payload v3 (no v2 reader; the format is still in development):

```json
{ "version": 3, "layout": 2,
  "views": [
    { "background": { "imageId": "retina-posterior-pole-od", "width": 1200, "height": 1200 },
      "layers": [ { "id": "...", "tool": "circle", "label": "", "color": "#dc2626", "strokeWidth": 3,
                    "center": { "x": 0.5, "y": 0.5 }, "radiusX": 0.1, "radiusY": 0.1 } ] },
    { "background": { "imageId": "retina-posterior-pole-os", "width": 1200, "height": 1200 }, "layers": [] } ] }
```

One `views` entry per enabled view (marks or not), unique `imageId`, coordinates normalized to that view. An answer with no marks anywhere is cleared, not stored. Each view also stores `background.svg`, the outline markup it was drawn on (plain SVG, at most 200k characters; Postgres compresses it on disk). Read and edit mode draw the saved outline, so a later change to the bundled file cannot misplace old marks; answers without it fall back to the bundled outline.

## Features (ported from the EMR annotator)

Toolbar: icon buttons in groups (view: select, pan, canvas lock, zoom, full screen, number markers, 1/2-up; draw: freehand, line, arrow, curve, circle/ellipse, rectangle, polygon, stamp list; text: text, callout, text size; outline and fill: colour, width, line style, corner shape, fill pattern and colour; history). Controls that do not apply to the active tool are disabled. Lock makes a drag pan instead of draw. Stamps are listed under Findings / Retina / Surgery (Retina first on eye outlines), filterable. Numbered gutter markers with leader lines. Mark list: select (highlights on the canvas), rename the note, show/hide, show/hide all, reorder, delete.
Not ported: moving or reshaping an existing mark (EMR has none), layer lock, class labels, template favourites, print layout.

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

- `src/annotation/model.ts` payload, validation, geometry (pure); `layers.ts` mark list and marker layout (pure)
- `src/annotation/templates.ts`, `templateData.ts`, `svg/` 226 outline views in 43 templates (generated from EMR, MIT; see below)
- `src/annotation/symbolData.ts` retina, general-findings, surgery stamps (unreviewed clinical conventions)
- `src/annotation/AnnotationCanvas.tsx` multi-view shell (chips, layout, shared toolbar, history, full screen, view picker); `ViewCanvas.tsx` one view's gestures; `Toolbar.tsx`, `icons.tsx`, `LayerShape.tsx`
- `src/AnnotationInput.tsx`, `AnnotationBuilder.tsx` the group's fill and builder components

## Anatomy outlines (synced from EMR)

`templateData.ts`, `templateAreas.ts`, `svg/` and the `anno__template_*` / `anno__view_*` keys in `public/locale/en.json` are generated; do not edit them by hand.

```bash
npm run sync:emr -- [--emr <EMR repo>] [--careui <careui checkout>]   # EMR also via $EMR_REPO; default ../../../../EMR
```

It reads `packages/emr-controller/src/recipes/anatomy/*.recipes.ts` and the matching SVGs, orders the 12 original templates first, then the rest by body area, and with `--careui` mirrors the data, SVGs and picker labels into careui's `anatomy-annotation/` template. An id that already ships must keep its asset, size and SVG bytes (saved drawings are tied to them); any difference aborts the run.

All outlines are **unreviewed clinical schematics** (EMR provenance: "Project-internal", `reviewStatus: unreviewed`). They are drawing backgrounds, not validated anatomical references; a clinical reviewer must sign off before any is treated as authoritative. New template and group labels live in `GROUPS` in the script.

Not done: PNG snapshot as an encounter file (needs the file-upload token flow; the drawing is in the answer JSON).

## Supported screens

The minimum supported phone width is 360px (CSS). At that width CARE's form card leaves the
annotation about 280px, and the one-row phone toolbar (tool, undo, lock view, move, finish,
cancel, More) is sized to fit it without wrapping. Below 360px the row may wrap but no control
is hidden.

## View order and removal

Views keep the order they were added in, except that a right/left (OD/OS) pair always sits
together, right (OD) first, ahead of single views. There is no manual reordering. Each image has
a remove (trash) button at its bottom-right corner; it is disabled while the view has marks or
is the only view.
