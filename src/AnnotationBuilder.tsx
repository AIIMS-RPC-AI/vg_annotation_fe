import { useTranslation } from "react-i18next";

import { templateOf, TEMPLATE_IDS } from "@/annotation/templates";
import type { HostGroupBuilderProps } from "@/hostTypes";

/** Builder inspector: which anatomy template the clinician draws on. */
export default function AnnotationBuilder({
  question,
  onChange,
}: HostGroupBuilderProps) {
  const { t } = useTranslation();
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{t("anno__template")}</span>
      <select
        className="w-full rounded-md border border-gray-300 px-2 py-1.5"
        value={templateOf(question.styling_metadata)}
        onChange={(e) =>
          onChange({
            styling_metadata: {
              ...question.styling_metadata,
              anatomyTemplate: e.target.value,
            },
          })
        }
      >
        {TEMPLATE_IDS.map((id) => (
          <option key={id} value={id}>
            {t(`anno__template_${id}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
