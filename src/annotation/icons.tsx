/**
 * Inline 24x24 stroke glyphs (stroke=currentColor), redrawn from the EMR icon set (MIT) so the
 * plugin needs no icon dependency. Decorative: every button that uses one carries its own label.
 */
const PATHS = {
  hand: [
    "M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2",
    "M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v6",
    "M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8",
    "M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15",
  ],
  move: [
    "M12 2v20",
    "m15 19-3 3-3-3",
    "m19 9 3 3-3 3",
    "M2 12h20",
    "m5 9-3 3 3 3",
    "m9 5 3-3 3 3",
  ],
  check: ["M20 6 9 17l-5-5"],
  select: ["M4 4l7.07 17 2.51-7.39L21 11.07z"],
  lock: [
    "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z",
    "M7 11V7a5 5 0 0 1 10 0v4",
  ],
  unlock: [
    "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z",
    "M7 11V7a5 5 0 0 1 9.9-1",
  ],
  freeform: ["M4 14c2-6 4-6 5-2s3 4 5-1 4-3 6 1"],
  line: ["M5 19 19 5"],
  arrow: ["M5 19 19 5", "M11 5h8v8"],
  curve: ["M6 19C6 9 18 15 18 5"],
  circle: ["M4 12a8 6 0 1 0 16 0a8 6 0 1 0-16 0"],
  rectangle: [
    "M5 6h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z",
  ],
  cornerSharp: ["M5 5h14v14H5z"],
  cornerRound: [
    "M10 5h4a5 5 0 0 1 5 5v4a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5v-4a5 5 0 0 1 5-5z",
  ],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z", "m21 21-4.3-4.3"],
  plus: ["M5 12h14", "M12 5v14"],
  close: ["M18 6 6 18", "M6 6l12 12"],
  polygon: ["m12 4 8 6-3 10H7L4 10z"],
  text: ["M6 6h12", "M12 6v13", "M9.5 19h5"],
  callout: ["M19 5 9 15", "M9 15h5", "M9 15v-5", "M3 21h7"],
  stamp: [
    "M12 3a3 3 0 0 1 3 3c0 2-1 3-1 5h-4c0-2-1-3-1-5a3 3 0 0 1 3-3z",
    "M6 15h12a1 1 0 0 1 1 1v2H5v-2a1 1 0 0 1 1-1z",
    "M5 21h14",
  ],
  undo: ["M3 7v6h6", "M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"],
  redo: ["M21 7v6h-6", "M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"],
  trash: [
    "M3 6h18",
    "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",
    "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",
  ],
  zoomIn: [
    "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z",
    "m21 21-4.35-4.35",
    "M11 8v6",
    "M8 11h6",
  ],
  zoomOut: [
    "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z",
    "m21 21-4.35-4.35",
    "M8 11h6",
  ],
  fit: [
    "M3 8V5a2 2 0 0 1 2-2h3",
    "M16 3h3a2 2 0 0 1 2 2v3",
    "M21 16v3a2 2 0 0 1-2 2h-3",
    "M8 21H5a2 2 0 0 1-2-2v-3",
    "M8 12h8",
  ],
  maximize: ["M15 3h6v6", "M9 21H3v-6", "M21 3l-7 7", "M3 21l7-7"],
  minimize: ["M4 14h6v6", "M20 10h-6V4", "M14 10l7-7", "M3 21l7-7"],
  markers: [
    "M10 6h11",
    "M10 12h11",
    "M10 18h11",
    "M4 6h1v4",
    "M4 10h2",
    "M6 18H4c0-1 2-2 2-3s-1-1.5-2-1",
  ],
  chevronLeft: ["m15 18-6-6 6-6"],
  chevronRight: ["m9 18 6-6-6-6"],
  eye: [
    "M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z",
    "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  ],
  eyeOff: [
    "M9.88 9.88a3 3 0 1 0 4.24 4.24",
    "M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68",
    "M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61",
    "m2 2 20 20",
  ],
  arrowUp: ["m5 12 7-7 7 7", "M12 19V5"],
  arrowDown: ["M12 5v14", "m19 12-7 7-7-7"],
  more: ["M5 12h.01", "M12 12h.01", "M19 12h.01"],
  layout1: ["M4 5h16v14H4z"],
  layout2: ["M4 5h16v14H4z", "M12 5v14"],
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
