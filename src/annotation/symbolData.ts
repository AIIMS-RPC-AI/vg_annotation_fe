// Generated from the EMR symbol sets (MIT): retina, general findings, surgery.
// Unreviewed clinical conventions: a clinician must sign off before production use.
import type { SymbolSet } from "./model.ts";

export const SYMBOL_SETS: readonly SymbolSet[] = [
  {
    "id": "general-findings",
    "label": "General findings",
    "presets": [
      {
        "id": "finding-inflammation",
        "label": "Inflammation",
        "tool": "polygon",
        "fillPattern": "hatch",
        "colour": "#dc2626",
        "width": 3
      },
      {
        "id": "finding-swelling",
        "label": "Swelling",
        "tool": "polygon",
        "strokeStyle": "dashed",
        "colour": "#0369a1",
        "width": 3
      },
      {
        "id": "finding-redness",
        "label": "Redness (erythema)",
        "tool": "polygon",
        "fillPattern": "hatch",
        "colour": "#f87171",
        "width": 2
      },
      {
        "id": "finding-lump",
        "label": "Lump or mass",
        "tool": "circle",
        "colour": "#7c3aed",
        "width": 3
      },
      {
        "id": "finding-scar",
        "label": "Scar",
        "tool": "curve",
        "colour": "#7e5a6b",
        "width": 3
      },
      {
        "id": "finding-staples",
        "label": "Staples",
        "tool": "curve",
        "strokeStyle": "stapled",
        "colour": "#475569",
        "width": 3
      },
      {
        "id": "finding-sutures",
        "label": "Sutures",
        "tool": "curve",
        "strokeStyle": "sutured",
        "colour": "#6d28d9",
        "width": 3
      },
      {
        "id": "finding-open-wound",
        "label": "Open wound",
        "tool": "polygon",
        "colour": "#7f1d1d",
        "width": 4
      },
      {
        "id": "finding-laceration",
        "label": "Laceration",
        "tool": "freeform",
        "colour": "#dc2626",
        "width": 3
      },
      {
        "id": "finding-bruise",
        "label": "Bruise (contusion)",
        "tool": "polygon",
        "fillPattern": "crosshatch",
        "colour": "#6d28d9",
        "width": 2
      },
      {
        "id": "finding-abrasion",
        "label": "Abrasion",
        "tool": "polygon",
        "fillPattern": "hatch",
        "colour": "#ea580c",
        "width": 2
      },
      {
        "id": "finding-ulcer",
        "label": "Ulcer",
        "tool": "circle",
        "fillPattern": "crosshatch",
        "colour": "#9f1239",
        "width": 3
      },
      {
        "id": "finding-burn",
        "label": "Burn",
        "tool": "polygon",
        "fillPattern": "hatch",
        "colour": "#c2410c",
        "width": 3
      },
      {
        "id": "finding-rash",
        "label": "Rash",
        "tool": "polygon",
        "strokeStyle": "dashed",
        "colour": "#be123c",
        "width": 2
      },
      {
        "id": "finding-tenderness",
        "label": "Tenderness",
        "tool": "callout",
        "colour": "#7c3aed",
        "width": 3
      },
      {
        "id": "finding-pain-point",
        "label": "Pain point",
        "tool": "arrow",
        "colour": "#dc2626",
        "width": 3
      }
    ]
  },
  {
    "id": "retina",
    "label": "Retina",
    "presets": [
      {
        "id": "retina-attached",
        "label": "Attached retina",
        "tool": "polygon",
        "colour": "#dc2626",
        "width": 3
      },
      {
        "id": "retina-detached",
        "label": "Detached retina",
        "tool": "polygon",
        "fillPattern": "hatch",
        "colour": "#2563eb",
        "width": 3
      },
      {
        "id": "retina-lattice",
        "label": "Lattice degeneration",
        "tool": "polygon",
        "fillPattern": "lattice",
        "colour": "#2563eb",
        "width": 3
      },
      {
        "id": "retina-break",
        "label": "Retinal break",
        "tool": "polygon",
        "colour": "#dc2626",
        "width": 3
      },
      {
        "id": "retina-arteriole",
        "label": "Arteriole",
        "tool": "curve",
        "colour": "#dc2626",
        "width": 2
      },
      {
        "id": "retina-vein",
        "label": "Vein",
        "tool": "curve",
        "colour": "#2563eb",
        "width": 3
      },
      {
        "id": "retina-haemorrhage",
        "label": "Haemorrhage",
        "tool": "freeform",
        "colour": "#b91c1c",
        "width": 3
      },
      {
        "id": "retina-vitreous-opacity",
        "label": "Vitreous opacity",
        "tool": "freeform",
        "colour": "#15803d",
        "width": 3
      },
      {
        "id": "retina-exudate",
        "label": "Exudate",
        "tool": "polygon",
        "colour": "#ca8a04",
        "width": 3
      },
      {
        "id": "retina-pigment",
        "label": "Pigment",
        "tool": "polygon",
        "colour": "#78350f",
        "width": 3
      },
      {
        "id": "retina-callout",
        "label": "Callout note",
        "tool": "callout",
        "colour": "#334155",
        "width": 3
      }
    ]
  },
  {
    "id": "surgery",
    "label": "Surgery",
    "presets": [
      {
        "id": "surgery-sutures",
        "label": "Sutures",
        "tool": "curve",
        "strokeStyle": "sutured",
        "colour": "#6d28d9",
        "width": 3
      },
      {
        "id": "surgery-incision",
        "label": "Incision",
        "tool": "curve",
        "colour": "#be123c",
        "width": 3
      },
      {
        "id": "surgery-planned-incision",
        "label": "Planned incision",
        "tool": "curve",
        "strokeStyle": "dashed",
        "colour": "#be123c",
        "width": 3
      },
      {
        "id": "surgery-excision-margin",
        "label": "Excision margin",
        "tool": "polygon",
        "strokeStyle": "dashed",
        "colour": "#b45309",
        "width": 3
      },
      {
        "id": "surgery-drain-site",
        "label": "Drain site",
        "tool": "arrow",
        "colour": "#0369a1",
        "width": 3
      },
      {
        "id": "surgery-area-to-excise",
        "label": "Area to excise",
        "tool": "polygon",
        "fillPattern": "hatch",
        "colour": "#be185d",
        "width": 2
      },
      {
        "id": "surgery-callout",
        "label": "Callout note",
        "tool": "callout",
        "colour": "#334155",
        "width": 3
      }
    ]
  }
];
