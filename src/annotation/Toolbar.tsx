import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";

import { Icon, type IconName } from "./icons.tsx";
import {
  CORNERS,
  FILL_PATTERNS,
  FILLABLE_TOOLS,
  FONT_SIZES,
  isDrawingTool,
  PALETTE,
  PEN_WIDTHS,
  STROKE_STYLES,
  type FillPattern,
  type Pen,
  type StrokeStyle,
  type Tool,
  type UiTool,
} from "./model.ts";
import { PHONE_TOOLS } from "./phone.ts";
import { SYMBOL_SETS } from "./symbolData.ts";

export const BUTTON =
  "rounded-md border border-gray-300 px-2 py-1 text-sm hover:bg-gray-100 disabled:opacity-50";
const ICON_BUTTON =
  "inline-flex items-center justify-center rounded-md border disabled:opacity-50";
const OFF = "border-gray-300 hover:bg-gray-100";
const ON =
  "border-primary bg-primary text-primary-foreground hover:bg-primary/90";
/** Hit target of every control (px, 36 minimum); inline because the host generates no plugin-only size classes. */
const HIT: CSSProperties = { minWidth: 36, height: 36 };

export interface ToolbarProps {
  /** Read-only readback keeps only pan, zoom and markers. */
  readOnly: boolean;
  tool: UiTool;
  stamp: string;
  onTool: (tool: UiTool) => void;
  onStamp: (id: string) => void;
  locked: boolean;
  onToggleLock: () => void;
  pen: Pen;
  onPen: (patch: Partial<Pen>) => void;
  textContent: string;
  onText: (text: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  canClear: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClear: () => void;
  zoom: number;
  onZoom: (action: "in" | "out" | "fit") => void;
  showMarkers: boolean;
  onToggleMarkers: () => void;
  /** The active outline is an eye view: list the Retina stamps first. */
  eyeView: boolean;
  /** Wide container: the toolbar is split in two, render it once per `part`. */
  vertical: boolean;
  /** With `vertical`: "top" is the view and history bar, "side" the annotation tools column. */
  part?: "top" | "side";
  /** Narrow editor: one row with the tool list, colour, history and a "more tools" panel. */
  phone: boolean;
  /** Phone: keep the image fixed (no pinch zoom or two-finger pan) while drawing or moving. */
  viewLocked: boolean;
  onToggleViewLock: () => void;
  /** Phone: a mark of the active view is selected, which is what enables the Move toggle. */
  markSelected: boolean;
  /** Phone Move toggle: pressed while moving; pressing it again is "done" and clears the selection. */
  moveMode: boolean;
  onToggleMove: () => void;
  /** Finish / Cancel the shape or freehand strokes in progress (always shown, disabled when n/a). */
  canFinish: boolean;
  canCancel: boolean;
  onFinish: () => void;
  onCancel: () => void;
  /** Active view's name and mark count, for the clear confirmation. */
  viewName: string;
  markCount: number;
}

const DRAW_TOOLS: readonly Tool[] = [
  "freeform",
  "line",
  "arrow",
  "curve",
  "circle",
  "rectangle",
  "polygon",
];
const TEXT_TOOLS: readonly Tool[] = ["text", "callout"];
/** A stamp's icon: its letter badge when it has one, else the glyph of the tool it draws with. */
function StampGlyph({ preset }: { preset: { tool: Tool; badge?: string } }) {
  return preset.badge ? (
    <span
      aria-hidden="true"
      className="text-xs font-semibold"
      style={{ minWidth: 20, textAlign: "center" }}
    >
      {preset.badge}
    </span>
  ) : (
    <Icon name={preset.tool} />
  );
}

/** Left-column mode: groups stack with horizontal dividers, buttons sit two to a row, popovers open rightwards. */
const VerticalContext = createContext(false);

const SELECT_STYLE: CSSProperties = { height: 36 };

/** Groups are told apart by a divider and announced by aria-label only; a group never splits when the bar wraps. */
function Group({
  label,
  divider = true,
  children,
}: {
  label: string;
  divider?: boolean;
  children: ReactNode;
}) {
  const vertical = useContext(VerticalContext);
  return (
    <div
      role="group"
      aria-label={label}
      className={
        vertical
          ? `grid grid-cols-2 items-center justify-items-start gap-0.5 ${divider ? "border-t border-gray-300 pt-1" : ""}`
          : `flex flex-wrap items-center gap-0.5 ${divider ? "border-l border-gray-300 pl-2" : ""}`
      }
    >
      {children}
    </div>
  );
}

function IconButton(p: {
  icon: IconName;
  label: string;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={`${ICON_BUTTON} ${p.pressed ? ON : OFF}`}
      style={HIT}
      title={p.label}
      aria-label={p.label}
      aria-pressed={p.pressed}
      disabled={p.disabled}
      onClick={p.onClick}
    >
      <Icon name={p.icon} />
    </button>
  );
}

/** Icon-sized (or, with `text`, text-sized) button that opens a small panel; closes on outside press or Escape. */
export function Popover(p: {
  label: string;
  disabled?: boolean;
  trigger: ReactNode;
  /** A function receives `close`, for items that are one-shot actions. */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Cap the panel height and scroll it (tall panels on a phone). */
  scroll?: boolean;
  /** The trigger is text (e.g. "2 views") rather than an icon. */
  text?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  // Room for a scrolling panel: open upwards when there is more space above, and never taller
  // than the space on that side (a phone screen is short).
  const [room, setRoom] = useState<{ up: boolean; max: number }>({
    up: false,
    max: 420,
  });
  const vertical = useContext(VerticalContext);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const press = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", press);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        className={`${ICON_BUTTON} ${OFF}`}
        style={p.text ? { ...HIT, padding: "0 10px", gap: 4 } : HIT}
        title={p.label}
        aria-label={p.label}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={p.disabled}
        onClick={(e) => {
          // Open leftwards when a 260px panel would run off the right edge (horizontal bar only).
          const r = e.currentTarget.getBoundingClientRect();
          setAlignRight(r.left + 260 > window.innerWidth);
          const below = window.innerHeight - r.bottom - 12;
          const above = r.top - 12;
          const up = below < 240 && above > below;
          setRoom({
            up,
            max: Math.min(420, Math.max(160, up ? above : below)),
          });
          setOpen((o) => !o);
        }}
      >
        {p.trigger}
      </button>
      {open && !p.disabled && (
        <div
          role="dialog"
          aria-label={p.label}
          className="flex flex-wrap items-center gap-1 rounded-md border border-gray-300 bg-white p-2 shadow-md"
          style={{
            position: "absolute",
            zIndex: 30,
            ...(vertical
              ? { top: 0, left: "100%", marginLeft: 4 }
              : {
                  ...(p.scroll && room.up
                    ? { bottom: "100%", marginBottom: 4 }
                    : { top: "100%", marginTop: 4 }),
                  ...(alignRight ? { right: 0 } : { left: 0 }),
                }),
            width: "max-content",
            maxWidth: "min(260px, calc(100vw - 16px))",
            ...(p.scroll ? { maxHeight: room.max, overflowY: "auto" } : {}),
          }}
        >
          {typeof p.children === "function"
            ? p.children(() => setOpen(false))
            : p.children}
        </div>
      )}
    </div>
  );
}

/**
 * Trash button that asks first. `inline` shows the question in the flow (inside a scrolling panel
 * a floating one would be clipped). Cancel has focus, so Enter or Escape never wipes by accident;
 * Escape cancels and is stopped here (the full-screen overlay skips it while a confirm is open).
 */
function ClearButton(p: {
  disabled: boolean;
  count: number;
  view: string;
  inline?: boolean;
  onClear: () => void;
  onDone?: () => void;
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const press = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    // Capture on window, like the full-screen overlay's own Escape, so Cancel wins without leaving full screen.
    const key = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("pointerdown", press);
    window.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", press);
      window.removeEventListener("keydown", key, true);
    };
  }, [open]);
  const label = t("anno__clear");
  const question = (
    <div
      role="alertdialog"
      aria-label={label}
      data-anno-confirm=""
      className={`rounded-md border border-gray-300 bg-white p-2 ${p.inline ? "mt-1 w-full" : "shadow-md"}`}
      style={
        p.inline
          ? undefined
          : {
              position: "absolute",
              zIndex: 30,
              top: "100%",
              marginTop: 4,
              ...(alignRight ? { right: 0 } : { left: 0 }),
              width: "max-content",
              maxWidth: "min(240px, calc(100vw - 16px))",
            }
      }
    >
      <p className="mb-2 text-sm">
        {t("anno__clear_confirm", { count: p.count, view: p.view })}
      </p>
      <div className="flex gap-1">
        <button
          type="button"
          className={`${ICON_BUTTON} px-2 text-sm`}
          style={{ height: 36, borderColor: "#b91c1c", color: "#b91c1c" }}
          onClick={() => {
            setOpen(false);
            p.onClear();
            p.onDone?.();
          }}
        >
          {label}
        </button>
        <button
          ref={cancelRef}
          type="button"
          className={`${ICON_BUTTON} px-2 text-sm ${OFF}`}
          style={{ height: 36 }}
          onClick={() => setOpen(false)}
        >
          {t("anno__cancel")}
        </button>
      </div>
    </div>
  );
  return (
    <div
      ref={ref}
      className={p.inline ? "w-full" : undefined}
      style={p.inline ? undefined : { position: "relative" }}
    >
      <button
        type="button"
        className={`${ICON_BUTTON} ${OFF} ${p.inline ? "gap-1 px-2 text-xs" : ""}`}
        style={HIT}
        title={label}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={p.disabled}
        onClick={(e) => {
          setAlignRight(
            e.currentTarget.getBoundingClientRect().left + 240 >
              window.innerWidth,
          );
          setOpen((o) => !o);
        }}
      >
        <Icon name="trash" />
        {p.inline && label}
      </button>
      {open && question}
    </div>
  );
}

/** Stamp search and list; `onPick` lets a host panel close after a choice. */
function StampList(p: {
  stamp: string;
  eyeView: boolean;
  onStamp: (id: string) => void;
  onPick?: () => void;
}) {
  const { t } = useTranslation();
  const [stampQuery, setStampQuery] = useState("");
  const stampQ = stampQuery.trim().toLowerCase();
  const stampSets = p.eyeView
    ? [...SYMBOL_SETS].sort(
        (a, b) => Number(b.id === "retina") - Number(a.id === "retina"),
      )
    : SYMBOL_SETS;
  const pick = (id: string) => {
    p.onStamp(id);
    p.onPick?.();
  };
  return (
    <>
      <input
        type="search"
        className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm"
        aria-label={t("anno__stamp_filter")}
        title={t("anno__stamp_filter")}
        placeholder={t("anno__stamp_filter")}
        value={stampQuery}
        onChange={(e) => setStampQuery(e.target.value)}
      />
      <ul
        className="w-full overflow-auto"
        style={{ maxHeight: 280, minWidth: 220 }}
      >
        <li>
          <button
            type="button"
            className={`${BUTTON} w-full text-left`}
            aria-pressed={!p.stamp}
            onClick={() => pick("")}
          >
            {t("anno__stamp_off")}
          </button>
        </li>
        {stampSets
          .filter((set) =>
            set.presets.some(
              (x) =>
                !stampQ ||
                t(`anno__stamp_${x.id}`, { defaultValue: x.label })
                  .toLowerCase()
                  .includes(stampQ),
            ),
          )
          .map((set) => (
            <li
              key={set.id}
              role="group"
              aria-label={t(`anno__set_${set.id}`, { defaultValue: set.label })}
            >
              <p className="mt-1 text-xs text-gray-600">
                {t(`anno__set_${set.id}`, { defaultValue: set.label })}
              </p>
              <ul>
                {set.presets.map((s) => {
                  const name = t(`anno__stamp_${s.id}`, {
                    defaultValue: s.label,
                  });
                  if (stampQ && !name.toLowerCase().includes(stampQ))
                    return null;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        className={`flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm ${p.stamp === s.id ? ON : "hover:bg-gray-100"}`}
                        title={name}
                        aria-pressed={p.stamp === s.id}
                        onClick={() => pick(s.id)}
                      >
                        <StampGlyph preset={s} />
                        {name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
      </ul>
    </>
  );
}

/** Phone tool list: every drawing tool as a row; the stamp row swaps the list for the stamp list. */
function ToolList(p: {
  tool: UiTool;
  stamp: string;
  eyeView: boolean;
  onTool: (tool: UiTool) => void;
  onStamp: (id: string) => void;
  close: () => void;
}) {
  const { t } = useTranslation();
  const [stamps, setStamps] = useState(false);
  if (stamps)
    return (
      <>
        <button
          type="button"
          className={`${BUTTON} flex w-full items-center gap-1`}
          onClick={() => setStamps(false)}
        >
          <Icon name="chevronLeft" size={16} />
          {t("anno__tools")}
        </button>
        <StampList
          stamp={p.stamp}
          eyeView={p.eyeView}
          onStamp={p.onStamp}
          onPick={p.close}
        />
      </>
    );
  return (
    <ul className="w-full" style={{ minWidth: 180 }}>
      {PHONE_TOOLS.map((id) => {
        const name = t(id === "stamp" ? "anno__stamp" : `anno__tool_${id}`);
        const on = id === "stamp" ? !!p.stamp : p.tool === id && !p.stamp;
        return (
          <li key={id}>
            <button
              type="button"
              className={`flex w-full items-center gap-2 rounded-md px-2 text-left text-sm ${on ? ON : "hover:bg-gray-100"}`}
              style={{ height: 36 }}
              aria-pressed={on}
              onClick={() => {
                if (id === "stamp") return setStamps(true);
                p.onTool(id);
                p.close();
              }}
            >
              <Icon name={id} />
              {name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** A labelled group inside the More panel; a disabled group is dimmed like the bar's disabled buttons. */
function Section(p: {
  label: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset
      disabled={p.disabled}
      className="flex w-full min-w-0 flex-wrap items-center gap-1 border-0 p-0"
      style={{ margin: 0, opacity: p.disabled ? 0.5 : 1 }}
    >
      <legend className="text-xs text-gray-600" style={{ padding: 0 }}>
        {p.label}
      </legend>
      {p.children}
    </fieldset>
  );
}

const Swatch = ({ color, size = 20 }: { color: string; size?: number }) => (
  <span
    aria-hidden="true"
    className="inline-block rounded-full border-2 border-gray-400"
    style={{
      backgroundColor: color,
      width: size,
      height: size,
      flexShrink: 0,
      boxSizing: "border-box",
    }}
  />
);

/** Colour presets plus the native picker; `onPick` gets the hex. */
function ColourChoices(p: {
  value: string;
  onPick: (hex: string) => void;
  customLabel: string;
}) {
  const { t } = useTranslation();
  return (
    <>
      {PALETTE.map((c) => (
        <button
          key={c.id}
          type="button"
          title={t(`anno__colour_${c.id}`)}
          aria-label={t(`anno__colour_${c.id}`)}
          aria-pressed={p.value === c.hex}
          className={`rounded-full border ${p.value === c.hex ? "ring-2 ring-offset-1 ring-gray-700" : "border-gray-300"}`}
          style={{ backgroundColor: c.hex, width: 28, height: 28 }}
          onClick={() => p.onPick(c.hex)}
        />
      ))}
      <input
        type="color"
        aria-label={p.customLabel}
        title={p.customLabel}
        value={p.value}
        onChange={(e) => p.onPick(e.target.value)}
      />
    </>
  );
}

/** Sample stroke so the choice is seen, not read. */
function LinePreview({ style, width }: { style: StrokeStyle; width: number }) {
  const ticks = style === "sutured" || style === "stapled";
  return (
    <svg
      viewBox="0 0 32 20"
      width={32}
      height={20}
      aria-hidden="true"
      stroke="currentColor"
      fill="none"
    >
      <line
        x1={3}
        y1={10}
        x2={29}
        y2={10}
        strokeWidth={width}
        strokeDasharray={style === "dashed" ? "5 3" : undefined}
        strokeLinecap="round"
      />
      {ticks &&
        [8, 14, 20, 26].map((x) => (
          <path
            key={x}
            d={
              style === "stapled"
                ? `M${x - 2} 5v10M${x - 2} 5h4M${x - 2} 15h4`
                : `M${x} 5v10`
            }
            strokeWidth={1.25}
          />
        ))}
    </svg>
  );
}

function FillPreview({
  pattern,
  color,
}: {
  pattern: FillPattern;
  color: string;
}) {
  return (
    <svg
      viewBox="0 0 20 20"
      width={20}
      height={20}
      aria-hidden="true"
      fill="none"
    >
      <rect
        x={2}
        y={2}
        width={16}
        height={16}
        stroke="currentColor"
        strokeWidth={1.25}
      />
      <g stroke={color} strokeWidth={1.25}>
        {pattern !== "none" && pattern !== "lattice" && (
          <path d="M2 18 18 2M2 10 10 2M10 18 18 10" />
        )}
        {pattern === "crosshatch" && (
          <path d="M2 2 18 18M10 2 18 10M2 10 10 18" />
        )}
        {pattern === "lattice" && (
          <path d="M7.3 2v16M12.7 2v16M2 7.3h16M2 12.7h16" />
        )}
      </g>
    </svg>
  );
}

/** The label/content box for the text and callout tools. */
export function TextField(p: {
  value: string;
  onChange: (text: string) => void;
}) {
  const { t } = useTranslation();
  return (
    <input
      className="w-full rounded-md border border-gray-300 px-2 text-sm"
      style={SELECT_STYLE}
      aria-label={t("anno__text_label")}
      title={t("anno__text_label")}
      placeholder={t("anno__text_placeholder")}
      value={p.value}
      onChange={(e) => p.onChange(e.target.value)}
    />
  );
}

/**
 * Four groups of icon buttons (view, draw, text, outline and fill) plus trailing history, in
 * one compact row. Controls that do not apply to the active tool are disabled rather than
 * removed, so the bar does not jump while the clinician switches tools.
 */
export function Toolbar(p: ToolbarProps) {
  const { t } = useTranslation();
  const drawing = isDrawingTool(p.tool);
  const usesText = p.tool === "text" || p.tool === "callout";
  const stroked = drawing && p.tool !== "text";
  const fillable = isDrawingTool(p.tool) && FILLABLE_TOOLS.has(p.tool);
  const activeStamp = SYMBOL_SETS.flatMap((x) => x.presets).find(
    (x) => x.id === p.stamp,
  );
  const strokeStyle = p.pen.strokeStyle ?? "solid";
  const fillPattern = p.pen.fillPattern ?? "none";
  const fillColour = p.pen.fillColor ?? p.pen.color;
  const toolButton = (id: Tool) => (
    <IconButton
      key={id}
      icon={id}
      label={t(`anno__tool_${id}`)}
      pressed={p.tool === id && !p.stamp}
      onClick={() => p.onTool(id)}
    />
  );
  const sizeChoices = FONT_SIZES.map((f) => (
    <button
      key={f}
      type="button"
      className={`${ICON_BUTTON} px-2 text-sm ${p.pen.fontSize === f ? ON : OFF}`}
      style={{ height: 36 }}
      title={`${t("anno__text_size")}: ${f}`}
      aria-label={`${t("anno__text_size")}: ${f}`}
      aria-pressed={p.pen.fontSize === f}
      onClick={() => p.onPen({ fontSize: f })}
    >
      {f}
    </button>
  ));
  const colourChoices = (
    <ColourChoices
      value={p.pen.color}
      customLabel={t("anno__colour_custom")}
      onPick={(color) => p.onPen({ color })}
    />
  );
  const widthChoices = [...new Set<number>([...PEN_WIDTHS, p.pen.width])]
    .sort((a, b) => a - b)
    .map((w) => (
      <button
        key={w}
        type="button"
        className={`${ICON_BUTTON} gap-1 px-2 text-xs ${p.pen.width === w ? ON : OFF}`}
        style={{ height: 36 }}
        title={t("anno__width_option", { count: w })}
        aria-label={t("anno__width_option", { count: w })}
        aria-pressed={p.pen.width === w}
        onClick={() => p.onPen({ width: w })}
      >
        <LinePreview style="solid" width={Math.min(w, 6)} />
        {t("anno__width_option", { count: w })}
      </button>
    ));
  const styleChoices = STROKE_STYLES.map((s) => (
    <button
      key={s}
      type="button"
      className={`${ICON_BUTTON} px-2 ${strokeStyle === s ? ON : OFF}`}
      style={{ height: 36 }}
      title={t(`anno__stroke_${s}`)}
      aria-label={t(`anno__stroke_${s}`)}
      aria-pressed={strokeStyle === s}
      onClick={() => p.onPen({ strokeStyle: s === "solid" ? undefined : s })}
    >
      <LinePreview style={s} width={2} />
    </button>
  ));
  const cornerChoices = CORNERS.map((c) => (
    <button
      key={c}
      type="button"
      className={`${ICON_BUTTON} ${(p.pen.corner ?? "round") === c ? ON : OFF}`}
      style={HIT}
      title={t(`anno__corner_${c}`)}
      aria-label={t(`anno__corner_${c}`)}
      aria-pressed={(p.pen.corner ?? "round") === c}
      onClick={() => p.onPen({ corner: c })}
    >
      <Icon name={c === "sharp" ? "cornerSharp" : "cornerRound"} />
    </button>
  ));
  const fillChoices = (
    <>
      <div
        role="group"
        aria-label={t("anno__fill")}
        className="flex w-full gap-1"
      >
        {FILL_PATTERNS.map((f) => (
          <button
            key={f}
            type="button"
            className={`${ICON_BUTTON} ${fillPattern === f ? ON : OFF}`}
            style={HIT}
            title={t(`anno__fill_${f}`)}
            aria-label={t(`anno__fill_${f}`)}
            aria-pressed={fillPattern === f}
            onClick={() => p.onPen({ fillPattern: f })}
          >
            <FillPreview pattern={f} color="currentColor" />
          </button>
        ))}
      </div>
      <div
        role="group"
        aria-label={t("anno__fill_colour")}
        className="flex w-full flex-wrap items-center gap-1"
      >
        <ColourChoices
          value={fillColour}
          customLabel={t("anno__fill_colour")}
          onPick={(fillColor) => p.onPen({ fillColor })}
        />
      </div>
    </>
  );
  const colourPopover = (
    <Popover
      label={t("anno__colour")}
      disabled={!drawing}
      trigger={<Swatch color={p.pen.color} size={24} />}
    >
      {colourChoices}
    </Popover>
  );
  const historyButtons = (
    <>
      <IconButton
        icon="undo"
        label={t("anno__undo")}
        disabled={!p.canUndo}
        onClick={p.onUndo}
      />
      <IconButton
        icon="redo"
        label={t("anno__redo")}
        disabled={!p.canRedo}
        onClick={p.onRedo}
      />
    </>
  );
  const finishCancel = (
    <>
      <IconButton
        icon="check"
        label={t("anno__finish_shape")}
        disabled={!p.canFinish}
        onClick={p.onFinish}
      />
      <IconButton
        icon="close"
        label={t("anno__cancel_shape")}
        disabled={!p.canCancel}
        onClick={p.onCancel}
      />
    </>
  );
  const viewGroup = (
    <Group label={t("anno__group_view")} divider={false}>
      {!p.readOnly && (
        <IconButton
          icon="select"
          label={t("anno__tool_select")}
          pressed={p.tool === "select"}
          onClick={() => p.onTool("select")}
        />
      )}
      <IconButton
        icon="hand"
        label={t("anno__tool_pan")}
        pressed={p.tool === "pan"}
        onClick={() => p.onTool("pan")}
      />
      {!p.readOnly && (
        <IconButton
          icon={p.locked ? "lock" : "unlock"}
          label={t("anno__lock")}
          pressed={p.locked}
          onClick={p.onToggleLock}
        />
      )}
      <IconButton
        icon="zoomOut"
        label={t("anno__zoom_out")}
        onClick={() => p.onZoom("out")}
      />
      <span className="min-w-9 text-center text-xs" aria-live="polite">
        {p.zoom}%
      </span>
      <IconButton
        icon="zoomIn"
        label={t("anno__zoom_in")}
        onClick={() => p.onZoom("in")}
      />
      <IconButton
        icon="fit"
        label={t("anno__zoom_fit")}
        onClick={() => p.onZoom("fit")}
      />
      <IconButton
        icon="markers"
        label={t("anno__markers")}
        pressed={p.showMarkers}
        onClick={p.onToggleMarkers}
      />
    </Group>
  );
  const side = p.vertical && p.part === "side";
  const showTop = !p.vertical || p.part === "top";
  const showSide = !p.vertical || p.part === "side";
  if (p.readOnly) {
    if (!showTop) return null;
    return (
      <div role="toolbar" aria-label={t("anno__toolbar")} className="flex">
        {viewGroup}
      </div>
    );
  }
  if (p.phone) {
    const activeTool = isDrawingTool(p.tool) ? p.tool : "freeform";
    return (
      <VerticalContext.Provider value={false}>
        <div className="space-y-1">
          <div
            role="toolbar"
            aria-label={t("anno__toolbar")}
            className="flex flex-nowrap items-center justify-between gap-1"
          >
            <Popover
              label={t("anno__tools")}
              trigger={
                <span className="text-primary">
                  {activeStamp ? (
                    <StampGlyph preset={activeStamp} />
                  ) : (
                    <Icon name={activeTool} />
                  )}
                </span>
              }
            >
              {(close) => (
                <ToolList
                  tool={p.tool}
                  stamp={p.stamp}
                  eyeView={p.eyeView}
                  onTool={p.onTool}
                  onStamp={p.onStamp}
                  close={close}
                />
              )}
            </Popover>
            {/* Seven fixed buttons fit CARE's narrow form card; colour and redo live in More. */}
            <IconButton
              icon="undo"
              label={t("anno__undo")}
              disabled={!p.canUndo}
              onClick={p.onUndo}
            />
            <IconButton
              icon={p.viewLocked ? "lock" : "unlock"}
              label={t("anno__lock_view")}
              pressed={p.viewLocked}
              onClick={p.onToggleViewLock}
            />
            <IconButton
              icon="move"
              label={t("anno__move_mark")}
              pressed={p.moveMode}
              disabled={!p.markSelected}
              onClick={p.onToggleMove}
            />
            {finishCancel}
            <Popover
              label={t("anno__more")}
              scroll
              trigger={<Icon name="more" />}
            >
              {(close) => (
                <>
                  <Section label={t("anno__colour")} disabled={!drawing}>
                    {colourChoices}
                  </Section>
                  <Section label={t("anno__group_history")}>
                    <IconButton
                      icon="redo"
                      label={t("anno__redo")}
                      disabled={!p.canRedo}
                      onClick={p.onRedo}
                    />
                  </Section>
                  <Section label={t("anno__width")} disabled={!stroked}>
                    {widthChoices}
                  </Section>
                  <Section label={t("anno__line_style")} disabled={!stroked}>
                    {styleChoices}
                  </Section>
                  <Section label={t("anno__corner")} disabled={!stroked}>
                    {cornerChoices}
                  </Section>
                  <Section label={t("anno__fill")} disabled={!fillable}>
                    {fillChoices}
                  </Section>
                  <Section label={t("anno__text_size")} disabled={!usesText}>
                    {sizeChoices}
                  </Section>
                  <Section label={t("anno__group_view")}>
                    <button
                      type="button"
                      className={`${ICON_BUTTON} ${OFF} gap-1 px-2 text-xs`}
                      style={{ height: 36 }}
                      onClick={() => {
                        p.onZoom("fit");
                        close();
                      }}
                    >
                      <Icon name="fit" />
                      {t("anno__zoom_fit")}
                    </button>
                    <button
                      type="button"
                      className={`${ICON_BUTTON} gap-1 px-2 text-xs ${p.showMarkers ? ON : OFF}`}
                      style={{ height: 36 }}
                      aria-pressed={p.showMarkers}
                      onClick={p.onToggleMarkers}
                    >
                      <Icon name="markers" />
                      {t("anno__markers")}
                    </button>
                  </Section>
                  <ClearButton
                    inline
                    disabled={!p.canClear}
                    count={p.markCount}
                    view={p.viewName}
                    onClear={p.onClear}
                    onDone={close}
                  />
                </>
              )}
            </Popover>
          </div>
          {usesText && <TextField value={p.textContent} onChange={p.onText} />}
        </div>
      </VerticalContext.Provider>
    );
  }
  return (
    <VerticalContext.Provider value={side}>
      <div className="space-y-1">
        <div
          className={
            side ? "space-y-1" : "flex flex-wrap items-center gap-x-2 gap-y-1"
          }
          role="toolbar"
          aria-label={t("anno__toolbar")}
        >
          {showTop && viewGroup}
          {showSide && (
            <>
              <Group label={t("anno__group_draw")} divider={!p.vertical}>
                {DRAW_TOOLS.map(toolButton)}
                <Popover
                  label={t("anno__stamp")}
                  trigger={
                    <span className={activeStamp ? "text-primary" : undefined}>
                      {activeStamp ? (
                        <StampGlyph preset={activeStamp} />
                      ) : (
                        <Icon name="stamp" />
                      )}
                    </span>
                  }
                >
                  <StampList
                    stamp={p.stamp}
                    eyeView={p.eyeView}
                    onStamp={p.onStamp}
                  />
                </Popover>
                {finishCancel}
              </Group>
              <Group label={t("anno__group_text")}>
                {TEXT_TOOLS.map(toolButton)}
                <Popover
                  label={t("anno__text_size")}
                  disabled={!usesText}
                  trigger={<span className="text-sm font-semibold">Aa</span>}
                >
                  {sizeChoices}
                </Popover>
              </Group>
              <Group label={t("anno__group_outline")}>
                {colourPopover}
                <Popover
                  label={t("anno__width")}
                  disabled={!stroked}
                  trigger={
                    <LinePreview
                      style="solid"
                      width={Math.min(p.pen.width, 6)}
                    />
                  }
                >
                  {widthChoices}
                </Popover>
                <Popover
                  label={t("anno__line_style")}
                  disabled={!stroked}
                  trigger={<LinePreview style={strokeStyle} width={2} />}
                >
                  {styleChoices}
                </Popover>
                <Popover
                  label={t("anno__corner")}
                  disabled={!stroked}
                  trigger={
                    <Icon
                      name={
                        p.pen.corner === "sharp" ? "cornerSharp" : "cornerRound"
                      }
                    />
                  }
                >
                  {cornerChoices}
                </Popover>
                <Popover
                  label={t("anno__fill")}
                  disabled={!fillable}
                  trigger={
                    <FillPreview pattern={fillPattern} color={fillColour} />
                  }
                >
                  {fillChoices}
                </Popover>
              </Group>
            </>
          )}
          {showTop && (
            <Group label={t("anno__group_history")}>
              {historyButtons}
              <ClearButton
                disabled={!p.canClear}
                count={p.markCount}
                view={p.viewName}
                onClear={p.onClear}
              />
            </Group>
          )}
        </div>
        {usesText && !p.vertical && (
          <TextField value={p.textContent} onChange={p.onText} />
        )}
      </div>
    </VerticalContext.Provider>
  );
}
