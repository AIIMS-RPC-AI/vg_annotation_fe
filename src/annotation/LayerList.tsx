import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Icon } from "./icons.tsx";
import { layerVisible } from "./layers.ts";
import type { Layer } from "./model.ts";
import { BUTTON } from "./Toolbar.tsx";

interface Props {
  layers: readonly Layer[];
  selectedId: string | null;
  readOnly: boolean;
  /** Which view these marks are on, e.g. "2. Retina posterior pole — left eye (OS)". */
  view: string;
  onSelect: (id: string | null) => void;
  onDeselect: () => void;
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
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-semibold">{t("anno__list")}</h4>
          <button
            type="button"
            className={small}
            disabled={!p.selectedId}
            onClick={p.onDeselect}
          >
            {t("anno__deselect")}
          </button>
        </div>
        {!p.readOnly && (
          <div className="flex gap-1">
            <button
              type="button"
              className={small}
              onClick={() => p.onShowAll(true)}
            >
              {t("anno__show_all")}
            </button>
            <button
              type="button"
              className={small}
              onClick={() => p.onShowAll(false)}
            >
              {t("anno__hide_all")}
            </button>
          </div>
        )}
      </div>
      <p className="text-xs text-gray-500">{p.view}</p>
      <ol className="space-y-1">
        {p.layers.map((layer, index) => {
          const number = index + 1;
          const name = layer.label || t(`anno__tool_${layer.tool}`);
          const selected = p.selectedId === layer.id;
          const visible = layerVisible(layer);
          return (
            <li
              key={layer.id}
              className={`space-y-1 rounded-md border px-2 py-1 ${selected ? "border-yellow-500 bg-yellow-50" : "border-gray-200"} ${visible ? "" : "opacity-60"}`}
            >
              {/* Row 1: number, tool and the view/order buttons. Row 2: the note and delete. */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-sm"
                  aria-pressed={selected}
                  aria-label={t("anno__select_mark", { number, name })}
                  onClick={() => p.onSelect(selected ? null : layer.id)}
                >
                  <span
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: layer.color }}
                  >
                    {number}
                  </span>
                  <span className="truncate text-xs text-gray-500">
                    {t(`anno__tool_${layer.tool}`)}
                  </span>
                </button>
                {p.readOnly ? (
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {layer.label}
                    {!visible && ` (${t("anno__hidden")})`}
                  </span>
                ) : (
                  <>
                    <button
                      type="button"
                      className={small}
                      aria-pressed={!visible}
                      title={visible ? t("anno__hide") : t("anno__show")}
                      aria-label={visible ? t("anno__hide") : t("anno__show")}
                      onClick={() => p.onToggle(layer.id)}
                    >
                      <Icon name={visible ? "eye" : "eyeOff"} size={16} />
                    </button>
                    <button
                      type="button"
                      className={small}
                      disabled={index === 0}
                      title={t("anno__move_up", { number })}
                      aria-label={t("anno__move_up", { number })}
                      onClick={() => p.onMove(layer.id, "up")}
                    >
                      <Icon name="arrowUp" size={16} />
                    </button>
                    <button
                      type="button"
                      className={small}
                      disabled={index === p.layers.length - 1}
                      title={t("anno__move_down", { number })}
                      aria-label={t("anno__move_down", { number })}
                      onClick={() => p.onMove(layer.id, "down")}
                    >
                      <Icon name="arrowDown" size={16} />
                    </button>
                  </>
                )}
              </div>
              {!p.readOnly && (
                <div className="flex items-center gap-2">
                  <LabelField
                    value={layer.label}
                    ariaLabel={t("anno__rename_mark", { number })}
                    onCommit={(label) => p.onRename(layer.id, label)}
                  />
                  <button
                    type="button"
                    className={small}
                    title={t("anno__delete_mark", { number })}
                    aria-label={t("anno__delete_mark", { number })}
                    onClick={() => p.onRemove(layer.id)}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
