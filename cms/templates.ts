import { parseTemplateSlots } from "../parse-template-slots.ts";

export const HEAD_PLACEHOLDER = "<!--__STACKBOX_HEAD__-->";

export type SlotOptions = {
  defaultContent?: string;
  default?: true;
  required?: true;
};

export type SlotMeta = {
  isDefault: boolean;
  required: boolean;
  defaultContent?: string;
};

export type TemplateDescriptor<
  Slots extends string = string,
  RequiredSlots extends Slots = never,
> = {
  readonly __kind: "template";
  html: string;
  slots: Record<Slots, SlotMeta>;
  requiredSlots: readonly RequiredSlots[];
};

export function isTemplate(value: unknown): value is TemplateDescriptor {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as TemplateDescriptor).__kind === "template" &&
    typeof (value as TemplateDescriptor).html === "string" &&
    typeof (value as TemplateDescriptor).slots === "object" &&
    (value as TemplateDescriptor).slots !== null &&
    Array.isArray((value as TemplateDescriptor).requiredSlots)
  );
}

type SlotRegistryEntry = {
  name: string;
  isDefault: boolean;
  required: boolean;
  defaultContent?: string;
  fragment: string;
};

export class TemplateBuildError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TemplateBuildError";
  }
}

class TemplateBuilderImpl<
  Slots extends string = never,
  RequiredSlots extends string = never,
> {
  private readonly registry = new Map<string, SlotRegistryEntry>();

  slot<const N extends string>(
    name: N,
    options?: SlotOptions,
  ): TemplateBuilderImpl<Slots | N, RequiredSlots>;
  slot<const N extends string>(
    name: N,
    options: SlotOptions & { required: true },
  ): TemplateBuilderImpl<Slots | N, RequiredSlots | N>;
  slot<const N extends string>(name: N, options: SlotOptions = {}) {
    if (!name || name.length === 0) {
      throw new TemplateBuildError("slot(name, options): name must be non-empty");
    }
    if (this.registry.has(name)) {
      throw new TemplateBuildError(`duplicate slot name "${name}"`);
    }

    const defaultContent = options.defaultContent;
    const dataDefaultAttr = options.default ? " data-default" : "";
    const inner = defaultContent ?? "";
    const fragment = `<slot name="${name}"${dataDefaultAttr}>${inner}</slot>`;

    this.registry.set(name, {
      name,
      isDefault: options.default === true,
      required: options.required === true,
      defaultContent,
      fragment,
    });

    return this as TemplateBuilderImpl<Slots | N, RequiredSlots>;
  }

  html(
    fn: (
      fragments: Record<Slots, string> & { __head: string },
    ) => string,
  ): TemplateDescriptor<Slots, RequiredSlots & Slots> {
    const entries = [...this.registry.values()];
    const defaultCount = entries.filter((e) => e.isDefault).length;

    if (entries.length === 0) {
      throw new TemplateBuildError("template must define at least one slot");
    }
    if (defaultCount !== 1) {
      throw new TemplateBuildError(
        `exactly one slot must have { default: true }; found ${defaultCount}`,
      );
    }

    const fragments = { __head: HEAD_PLACEHOLDER } as Record<
      string,
      string
    > & { __head: string };
    for (const entry of entries) {
      fragments[entry.name] = entry.fragment;
    }

    const html = fn(fragments as Record<Slots, string> & { __head: string });

    if (!html.includes(HEAD_PLACEHOLDER)) {
      throw new TemplateBuildError(
        `template HTML must include __head placeholder (${HEAD_PLACEHOLDER})`,
      );
    }

    const slots = {} as Record<Slots, SlotMeta>;
    const requiredSlots: (RequiredSlots & Slots)[] = [];

    for (const entry of entries) {
      slots[entry.name as Slots] = {
        isDefault: entry.isDefault,
        required: entry.required,
        defaultContent: entry.defaultContent,
      };
      if (entry.required) {
        requiredSlots.push(entry.name as RequiredSlots & Slots);
      }
    }

    const descriptor: TemplateDescriptor<Slots, RequiredSlots & Slots> = {
      __kind: "template" as const,
      html,
      slots,
      requiredSlots,
    };

    validateTemplateSlots(descriptor, entries);

    return descriptor;
  }
}

function validateTemplateSlots(
  descriptor: TemplateDescriptor<string, string>,
  entries: SlotRegistryEntry[],
): void {
  const parsed = parseTemplateSlots(descriptor.html);
  const parsedNames = new Set(parsed.map((s) => s.name));
  const registryNames = new Set(entries.map((e) => e.name));

  for (const name of registryNames) {
    if (!parsedNames.has(name)) {
      throw new TemplateBuildError(
        `slot "${name}" registered but missing from template HTML`,
      );
    }
  }

  for (const slot of parsed) {
    if (!registryNames.has(slot.name)) {
      throw new TemplateBuildError(
        `slot "${slot.name}" found in HTML but not registered via .slot()`,
      );
    }
    const meta = descriptor.slots[slot.name];
    if (!meta) continue;

    if (meta.isDefault !== slot.isDefault) {
      throw new TemplateBuildError(
        `default slot mismatch for "${slot.name}" (registry vs parsed HTML)`,
      );
    }
  }

  const defaultSlot = parsed.find((s) => s.isDefault);
  const registryDefault = entries.find((e) => e.isDefault);
  if (defaultSlot && registryDefault && defaultSlot.name !== registryDefault.name) {
    throw new TemplateBuildError("default slot name mismatch");
  }
}

export function createTemplate<
  Slots extends string,
  RequiredSlots extends Slots,
>(
  setup: (
    t: TemplateBuilderImpl<never, never>,
  ) => TemplateDescriptor<Slots, RequiredSlots>,
): TemplateDescriptor<Slots, RequiredSlots> {
  return setup(new TemplateBuilderImpl<never, never>());
}
