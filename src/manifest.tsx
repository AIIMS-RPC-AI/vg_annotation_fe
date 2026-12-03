import { lazy, type FC, type LazyExoticComponent } from "react";

import type { HostGroupBuilderProps, HostGroupInputProps } from "@/hostTypes";

/**
 * Structural mirror of the host's manifest field this plugin uses.
 * Verify against `care_fe/src/pluginTypes.ts` (`registeredQuestionGroups`).
 *
 * Persistence: this is a registered question GROUP, not a structured type. Core owns the
 * group's child answers, so the drawing rides as the ordinary `text` child `annotation`
 * (a JSON string) through the stock questionnaire submit. No backend change.
 */
interface GroupDefinition {
  type: string;
  label: string;
  subjects: string[];
  schema: { link_id: string; text: string; type: string }[];
  builder: LazyExoticComponent<FC<HostGroupBuilderProps>>;
  component: LazyExoticComponent<FC<HostGroupInputProps>>;
}

const group: GroupDefinition = {
  type: "vg_annotation_fe.anatomy_annotation",
  label: "Anatomy annotation",
  subjects: ["patient", "encounter"],
  schema: [{ link_id: "annotation", text: "Annotation", type: "text" }],
  builder: lazy(() => import("@/AnnotationBuilder")),
  component: lazy(() => import("@/AnnotationInput")),
};

const manifest = {
  plugin: "vg_annotation_fe",
  routes: {},
  extends: [],
  components: {},
  registeredQuestionGroups: [group],
};

export default manifest;
