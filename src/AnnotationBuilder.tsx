import { useState } from "react";
import { useTranslation } from "react-i18next";

import { LAYOUTS } from "@/annotation/model";
import {
  defaultViewsOf,
  layoutOf,
  pickableTemplatesOf,
  setAllowedTemplates,
  templateOf,
  templatesByArea,
  toggleDefaultView,
  viewsOfTemplate,
  withTemplate,
} from "@/annotation/templates";
import type { HostGroupBuilderProps } from "@/hostTypes";

const FIELD = "w-full rounded-md border border-gray-300 px-2 py-1.5";

/**
 * Builder inspector: the anatomy template (listed by body area), which of its views start
 * enabled, and the default 1-up or 2-up layout. Saved in the group question's styling_metadata.
 */
export default function AnnotationBuilder({
  question,
  onChange,
}: HostGroupBuilderProps) {
  const { t } = useTranslation();
  const styling = question.styling_metadata;
  const template = templateOf(styling);
  const enabled = defaultViewsOf(styling);
  const layout = layoutOf(styling);
  const allowed = pickableTemplatesOf(styling);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  // Search matches an area name (keeps all its templates) or a template name.
  const tree = templatesByArea().flatMap(({ area, templates }) => {
    if (!q || t(`anno__area_${area}`).toLowerCase().includes(q))
      return [{ area, templates }];
    const hits = templates.filter((id) =>
      t(`anno__template_${id}`).toLowerCase().includes(q),
    );
    return hits.length ? [{ area, templates: hits }] : [];
  });
  const save = (next: Record<string, unknown>) =>
    onChange({ styling_metadata: next });
  const viewName = (id: string, fallback: string) =>
    t(`anno__view_${id}`, { defaultValue: fallback });
  const views = viewsOfTemplate(template);
  const shown = views.filter((v) => enabled.includes(v.id));
  return (
    <div className="space-y-3 text-sm">
      <label className="block space-y-1">
        <span className="font-medium">{t("anno__template")}</span>
        <select
          className={FIELD}
          value={template}
          onChange={(e) => save(withTemplate(styling, e.target.value))}
        >
          {templatesByArea().map(({ area, templates }) => (
            <optgroup key={area} label={t(`anno__area_${area}`)}>
              {templates.map((id) => (
                <option key={id} value={id}>
                  {t(`anno__template_${id}`)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>
      <fieldset className="space-y-1">
        <legend className="font-medium">{t("anno__default_views")}</legend>
        {views.map((v) => (
          <label key={v.id} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={enabled.includes(v.id)}
              disabled={enabled.length === 1 && enabled.includes(v.id)}
              onChange={() => save(toggleDefaultView(styling, v.id))}
            />
            <span>{viewName(v.id, v.label)}</span>
          </label>
        ))}
      </fieldset>
      <details className="space-y-1">
        <summary className="cursor-pointer font-medium">
          {t("anno__allowed_templates", { count: allowed.length })}
        </summary>
        <p className="text-gray-600">{t("anno__allowed_templates_help")}</p>
        <input
          type="search"
          className={FIELD}
          placeholder={t("anno__find_template")}
          aria-label={t("anno__find_template")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {!tree.length && <p className="text-gray-600">{t("anno__no_match")}</p>}
        <ul role="tree" className="space-y-0.5">
          {tree.map(({ area, templates }) => {
            const on = templates.filter((id) => allowed.includes(id)).length;
            return (
              <li key={area} role="treeitem">
                <details open={!!q || templates.includes(template)}>
                  <summary className="cursor-pointer py-0.5">
                    <input
                      type="checkbox"
                      aria-label={t(`anno__area_${area}`)}
                      checked={on === templates.length}
                      ref={(el) => {
                        if (el)
                          el.indeterminate = on > 0 && on < templates.length;
                      }}
                      className="mx-1 align-middle"
                      onClick={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        save(
                          setAllowedTemplates(
                            styling,
                            templates,
                            e.target.checked,
                          ),
                        )
                      }
                    />
                    <span>{t(`anno__area_${area}`)}</span>
                    <span className="ml-2 text-gray-500">
                      {on}/{templates.length}
                    </span>
                  </summary>
                  <ul role="group" className="space-y-0.5 pl-6">
                    {templates.map((id) => (
                      <li key={id} role="treeitem">
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={allowed.includes(id)}
                            disabled={id === template}
                            onChange={(e) =>
                              save(
                                setAllowedTemplates(
                                  styling,
                                  [id],
                                  e.target.checked,
                                ),
                              )
                            }
                          />
                          <span>{t(`anno__template_${id}`)}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </details>
              </li>
            );
          })}
        </ul>
      </details>
      <label className="block space-y-1">
        <span className="font-medium">{t("anno__default_layout")}</span>
        <select
          className={FIELD}
          value={layout}
          onChange={(e) =>
            save({
              ...styling,
              layout: LAYOUTS.find((l) => String(l) === e.target.value) ?? 1,
            })
          }
        >
          {LAYOUTS.map((n) => (
            <option key={n} value={n}>
              {t("anno__layout_option", { count: n })}
            </option>
          ))}
        </select>
      </label>
      <p className="text-gray-600">
        {t("anno__builder_summary", {
          count: shown.length,
          views: shown.map((v) => viewName(v.id, v.label)).join(", "),
          layout: t("anno__layout_option", { count: layout }),
        })}
      </p>
    </div>
  );
}
