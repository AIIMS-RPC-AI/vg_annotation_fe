import { useTranslation } from "react-i18next";

import {
  FILL_PATTERNS,
  FONT_SIZES,
  PALETTE,
  PEN_WIDTHS,
  STROKE_STYLES,
  UI_TOOLS,
  type Pen,
  type UiTool,
} from "./model.ts";
import { SYMBOL_SETS } from "./symbolData.ts";
import type { AnatomyView } from "./templates.ts";

export const BUTTON =
  "rounded-md border border-gray-300 px-2 py-1 text-sm hover:bg-gray-100 disabled:opacity-50";

export interface ToolbarProps {
  views: readonly AnatomyView[];
  viewId: string;
  viewLocked: boolean;
  onView: (id: string) => void;
  tool: UiTool;
  stamp: string;
  onTool: (tool: UiTool) => void;
  onStamp: (id: string) => void;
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
  /** A click-built polygon or curve is in progress. */
  drafting: boolean;
  onFinish: () => void;
}

/** Everything the clinician sets before drawing: view, tool, stamp, pen, history and zoom. */
export function Toolbar(p: ToolbarProps) {
  const { t } = useTranslation();
  const usesText = p.tool === "text" || p.tool === "callout";
  return (
    <div className="space-y-2" role="toolbar" aria-label={t("anno__toolbar")}>
      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label={t("anno__view")}
          className={BUTTON}
          value={p.viewId}
          disabled={p.viewLocked || p.views.length < 2}
          title={p.viewLocked ? t("anno__view_locked") : undefined}
          onChange={(e) => p.onView(e.target.value)}
        >
          {p.views.map((v) => (
            <option key={v.id} value={v.id}>
              {t(`anno__view_${v.id}`, { defaultValue: v.label })}
            </option>
          ))}
        </select>
        {UI_TOOLS.map((id) => {
          const active = p.tool === id && !p.stamp;
          return (
            <button
              key={id}
              type="button"
              className={`${BUTTON} ${active ? "bg-gray-200 font-semibold" : ""}`}
              aria-pressed={active}
              onClick={() => p.onTool(id)}
            >
              {t(`anno__tool_${id}`)}
            </button>
          );
        })}
        <select
          aria-label={t("anno__symbol")}
          className={BUTTON}
          value={p.stamp}
          onChange={(e) => p.onStamp(e.target.value)}
        >
          <option value="">{t("anno__symbol_none")}</option>
          {SYMBOL_SETS.map((set) => (
            <optgroup
              key={set.id}
              label={t(`anno__set_${set.id}`, { defaultValue: set.label })}
            >
              {set.presets.map((s) => (
                <option key={s.id} value={s.id}>
                  {t(`anno__stamp_${s.id}`, { defaultValue: s.label })}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1" role="group" aria-label={t("anno__colour")}>
          {PALETTE.map((c) => (
            <button
              key={c.id}
              type="button"
              title={t(`anno__colour_${c.id}`)}
              aria-label={t(`anno__colour_${c.id}`)}
              aria-pressed={p.pen.color === c.hex}
              className={`h-6 w-6 rounded-full border ${p.pen.color === c.hex ? "ring-2 ring-offset-1 ring-gray-700" : "border-gray-300"}`}
              style={{ backgroundColor: c.hex }}
              onClick={() => p.onPen({ color: c.hex })}
            />
          ))}
          <input
            type="color"
            aria-label={t("anno__colour_custom")}
            title={t("anno__colour_custom")}
            value={p.pen.color}
            onChange={(e) => p.onPen({ color: e.target.value })}
          />
        </div>
        <select
          aria-label={t("anno__width")}
          className={BUTTON}
          value={p.pen.width}
          onChange={(e) => p.onPen({ width: Number(e.target.value) })}
        >
          {[...new Set<number>([...PEN_WIDTHS, p.pen.width])]
            .sort((a, b) => a - b)
            .map((w) => (
              <option key={w} value={w}>
                {t("anno__width_option", { count: w })}
              </option>
            ))}
        </select>
        <select
          aria-label={t("anno__line_style")}
          className={BUTTON}
          value={p.pen.strokeStyle ?? "solid"}
          onChange={(e) =>
            p.onPen({
              strokeStyle:
                e.target.value === "solid"
                  ? undefined
                  : STROKE_STYLES.find((s) => s === e.target.value),
            })
          }
        >
          {STROKE_STYLES.map((s) => (
            <option key={s} value={s}>
              {t(`anno__stroke_${s}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t("anno__fill")}
          className={BUTTON}
          value={p.pen.fillPattern ?? "none"}
          onChange={(e) =>
            p.onPen({ fillPattern: FILL_PATTERNS.find((f) => f === e.target.value) })
          }
        >
          {FILL_PATTERNS.map((f) => (
            <option key={f} value={f}>
              {t(`anno__fill_${f}`)}
            </option>
          ))}
        </select>
        <select
          aria-label={t("anno__text_size")}
          className={BUTTON}
          value={p.pen.fontSize}
          onChange={(e) => p.onPen({ fontSize: Number(e.target.value) })}
        >
          {FONT_SIZES.map((f) => (
            <option key={f} value={f}>
              {t("anno__text_size_option", { size: f })}
            </option>
          ))}
        </select>
        {usesText && (
          <input
            className="rounded-md border border-gray-300 px-2 py-1 text-sm"
            aria-label={t("anno__text_label")}
            placeholder={t("anno__text_placeholder")}
            value={p.textContent}
            onChange={(e) => p.onText(e.target.value)}
          />
        )}
        {p.drafting && (
          <button type="button" className={BUTTON} onClick={p.onFinish}>
            {t("anno__finish")}
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={BUTTON} disabled={!p.canUndo} onClick={p.onUndo}>
          {t("anno__undo")}
        </button>
        <button type="button" className={BUTTON} disabled={!p.canRedo} onClick={p.onRedo}>
          {t("anno__redo")}
        </button>
        <button type="button" className={BUTTON} disabled={!p.canClear} onClick={p.onClear}>
          {t("anno__clear")}
        </button>
        <span className="mx-1 text-gray-300">|</span>
        <button type="button" className={BUTTON} aria-label={t("anno__zoom_out")} onClick={() => p.onZoom("out")}>
          −
        </button>
        <span className="min-w-10 text-center text-sm" aria-live="polite">
          {p.zoom}%
        </span>
        <button type="button" className={BUTTON} aria-label={t("anno__zoom_in")} onClick={() => p.onZoom("in")}>
          +
        </button>
        <button type="button" className={BUTTON} onClick={() => p.onZoom("fit")}>
          {t("anno__zoom_fit")}
        </button>
        <button
          type="button"
          className={`${BUTTON} ${p.showMarkers ? "bg-gray-200" : ""}`}
          aria-pressed={p.showMarkers}
          onClick={p.onToggleMarkers}
        >
          {t("anno__markers")}
        </button>
      </div>
    </div>
  );
}
