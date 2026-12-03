/**
 * Structural mirror of the host's group contract. Plugins are separate builds, so
 * care_fe's types cannot be imported. Verify against
 * `care_fe/src/components/QuestionnaireV2/groups/registry.ts`.
 */
export interface HostQuestion {
  styling_metadata?: Record<string, unknown>;
}

export interface HostResponseValue {
  type: string;
  value?: unknown;
}

export interface HostGroupField {
  response: { values: HostResponseValue[] };
  disabled: boolean;
}

export interface HostGroupInputProps {
  question: HostQuestion;
  fields: Record<string, HostGroupField | null>;
  onChange: (updates: Record<string, { values: HostResponseValue[] }>) => void;
  disabled: boolean;
}

export interface HostGroupBuilderProps {
  question: HostQuestion;
  onChange: (patch: { styling_metadata: Record<string, unknown> }) => void;
}
