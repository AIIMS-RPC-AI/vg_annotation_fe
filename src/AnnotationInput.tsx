import { useTranslation } from "react-i18next";

import { AnnotationCanvas } from "@/annotation/AnnotationCanvas";
import {
  parseAnnotation,
  serializeAnnotation,
  type AnnotationDocument,
} from "@/annotation/model";
import { findView, templateOf, viewsOfTemplate } from "@/annotation/templates";
import type { HostGroupInputProps } from "@/hostTypes";

/** Local key of the one text child the group stores the drawing in; see manifest.tsx. */
export const ANNOTATION_FIELD = "annotation";

/** Fill and readback for the annotation group: the canvas plus a plain-words summary. */
export default function AnnotationInput({
  question,
  fields,
  onChange,
  disabled,
}: HostGroupInputProps) {
  const { t } = useTranslation();
  const field = fields[ANNOTATION_FIELD];
  if (!field) return null;

  const stored = field.response.values[0]?.value;
  const doc = parseAnnotation(typeof stored === "string" ? stored : null);
  const readOnly = disabled || field.disabled;
  const views = viewsOfTemplate(templateOf(question.styling_metadata));

  const save = (next: AnnotationDocument | null) =>
    onChange({
      [ANNOTATION_FIELD]: {
        values: next?.layers.length
          ? [{ type: "string", value: serializeAnnotation(next) }]
          : [],
      },
    });

  return (
    <div className="space-y-2">
      <AnnotationCanvas
        doc={doc}
        views={views}
        readOnly={readOnly}
        onChange={save}
      />
      {doc && (
        <p className="text-sm text-gray-700">
          {t("anno__summary", {
            count: doc.layers.length,
            view: findView(doc.background.imageId)?.label ?? doc.background.imageId,
          })}
        </p>
      )}
      {readOnly && typeof stored === "string" && stored && (
        <details className="text-xs text-gray-600">
          <summary>{t("anno__json")}</summary>
          <pre className="overflow-x-auto whitespace-pre-wrap break-all">
            {stored}
          </pre>
        </details>
      )}
    </div>
  );
}
