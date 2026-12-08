import { useTranslation } from "react-i18next";

import { AnnotationCanvas } from "@/annotation/AnnotationCanvas";
import {
  markCount,
  parseAnnotation,
  serializeAnnotation,
  type AnnotationDocument,
} from "@/annotation/model";
import {
  defaultViewsOf,
  layoutOf,
  pickableTemplatesOf,
} from "@/annotation/templates";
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
  const styling = question.styling_metadata;

  const save = (next: AnnotationDocument | null) =>
    onChange({
      [ANNOTATION_FIELD]: {
        values:
          next && markCount(next)
            ? [{ type: "string", value: serializeAnnotation(next) }]
            : [],
      },
    });

  return (
    <div className="space-y-2">
      <AnnotationCanvas
        doc={doc}
        defaultViews={defaultViewsOf(styling)}
        defaultLayout={layoutOf(styling)}
        pickable={pickableTemplatesOf(styling)}
        readOnly={readOnly}
        onChange={save}
      />
    </div>
  );
}
