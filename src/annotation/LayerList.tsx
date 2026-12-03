import { useState } from "react";
import { useTranslation } from "react-i18next";

import { BUTTON } from "./Toolbar.tsx";
import { layerVisible } from "./layers.ts";
import type { Layer } from "./model.ts";

interface Props {
  layers: readonly Layer[];
  selectedId: string | null;
  readOnly: boolean;
  onSelect: (id: string | null) => void;
  onRename: (id: string, label: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onMove: (id: string, direction: "up" | "down") => void;
  onShowAll: (visible: boolean) => void;
}

/** Label text field that commits on blur or Enter so one edit is one undo step. */
function LabelField({
  value,
  ariaLabel,
  onCommit,
}: {
  value: string;
  ariaLabel: string;
  onCommit: (label: string) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft !== null && draft.trim() !== value) onCommit(draft);
    setDraft(null);
  };
  return (
    <input
      className="min-w-0 flex-1 rounded border border-gray-300 px-1.5 py-0.5 text-sm"
      aria-label={ariaLabel}
      value={draft ?? value}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") setDraft(null);
      }}
    />
  );
}

/**
 * The numbered mark list: select to highlight, rename, hide, reorder, delete. Read-only it is
 * a plain legend (number, swatch, tool, label); selecting still works.
 */
export function LayerList(p: Props) {
  const { t } = useTranslation();
  if (!p.layers.length) return null;
  const small = `${BUTTON} !px-1.5 !py-0.5 text-xs`;
  return (
    <section aria-label={t("anno__list")} className="space-y-1">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold">{t("anno__list")}</h4>
        {!p.readOnly && (
          <div className="flex gap-1">
            <button type="button" className={small} onClick={() => p.onShowAll(true)}>
              {t("anno__show_all")}
            </button>
            <button type="button" className={small} onClick={() => p.onShowAll(false)}>
              {t("anno__hide_all")}
            </button>
          </div>
        )}
      </div>
      <ol className="space-y-1">
        {p.layers.map((layer, index) => {
          const number = index + 1;
          const name = layer.label || t(`anno__tool_${layer.tool}`);
          const selected = p.selectedId === layer.id;
          const visible = layerVisible(layer);
          return (
            <li
              key={layer.id}
              className={`flex items-center gap-2 rounded-md border px-2 py-1 ${selected ? "border-yellow-500 bg-yellow-50" : "border-gray-200"} ${visible ? "" : "opacity-60"}`}
            >
              <button
                type="button"
                className="flex shrink-0 items-center gap-1.5 text-sm"
                aria-pressed={selected}
                aria-label={t("anno__select_mark", { number, name })}
                onClick={() => p.onSelect(selected ? null : layer.id)}
              >
                <span
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: layer.color }}
                >
                  {number}
                </span>
                <span className="text-xs text-gray-500">
                  {t(`anno__tool_${layer.tool}`)}
                </span>
              </button>
              {p.readOnly ? (
                <span className="min-w-0 flex-1 truncate text-sm">
                  {name}
                  {!visible && ` (${t("anno__hidden")})`}
                </span>
              ) : (
                <>
                  <LabelField
                    value={layer.label}
                    ariaLabel={t("anno__rename_mark", { number })}
                    onCommit={(label) => p.onRename(layer.id, label)}
                  />
                  <button
                    type="button"
                    className={small}
                    aria-pressed={!visible}
                    onClick={() => p.onToggle(layer.id)}
                  >
                    {visible ? t("anno__hide") : t("anno__show")}
                  </button>
                  <button
                    type="button"
                    className={small}
                    disabled={index === 0}
                    aria-label={t("anno__move_up", { number })}
                    onClick={() => p.onMove(layer.id, "up")}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className={small}
                    disabled={index === p.layers.length - 1}
                    aria-label={t("anno__move_down", { number })}
                    onClick={() => p.onMove(layer.id, "down")}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className={small}
                    aria-label={t("anno__delete_mark", { number })}
                    onClick={() => p.onRemove(layer.id)}
                  >
                    {t("anno__delete")}
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
