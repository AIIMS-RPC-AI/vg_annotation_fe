import { ANATOMY_VIEWS, type AnatomyView } from "./templateData.ts";

export type { AnatomyView };

/** Template ids in builder order; each is a set of outline views (e.g. OD/OS) the clinician can switch between. */
export const TEMPLATE_IDS: readonly string[] = [
  ...new Set(ANATOMY_VIEWS.map((view) => view.group)),
];

export const DEFAULT_TEMPLATE = TEMPLATE_IDS[0];

export const isTemplateId = (value: unknown): value is string =>
  typeof value === "string" && TEMPLATE_IDS.includes(value);

export const viewsOfTemplate = (template: string): AnatomyView[] =>
  ANATOMY_VIEWS.filter((view) => view.group === template);

export const findView = (viewId: string): AnatomyView | undefined =>
  ANATOMY_VIEWS.find((view) => view.id === viewId);

/**
 * The template a builder saved on the question, falling back to the default so an
 * unset or stale value (a template renamed in a later release) still renders.
 */
export function templateOf(
  styling: Record<string, unknown> | undefined,
): string {
  const saved = styling?.anatomyTemplate;
  return isTemplateId(saved) ? saved : DEFAULT_TEMPLATE;
}
