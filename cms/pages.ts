import { isModule, type Module } from "./modules.ts";
import type { SiteSettings } from "./site.ts";
import { isTemplate, type TemplateDescriptor } from "./templates.ts";

export type PageMeta = {
  description?: string;
  robots?: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterCard?: string;
};

export type RenderContext = {
  projectRoot: string;
  site: SiteSettings;
};

type SlotContent = Module | string;

function isSlotContent(value: unknown): value is SlotContent {
  return typeof value === "string" || isModule(value);
}

function slotHasContent(items: SlotContent[]): boolean {
  return items.some(
    (item) => isModule(item) || (typeof item === "string" && item.trim().length > 0),
  );
}

export type Page<
  Slots extends string = string,
  RequiredSlots extends Slots = never,
> = {
  readonly __kind: "page";
  path: string;
  template: TemplateDescriptor<Slots, RequiredSlots>;
  title: string;
  meta?: PageMeta;
  slots: {
    [K in RequiredSlots]: SlotContent[];
  } & Partial<Record<Exclude<Slots, RequiredSlots>, SlotContent[]>>;
};

export type PageSource = {
  readonly __kind: "pageSource";
  resolve(ctx: RenderContext): Page[] | Promise<Page[]>;
};

export function isPage(value: unknown): value is Page {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as Page).__kind === "page" &&
    typeof (value as Page).path === "string" &&
    (value as Page).path.length > 0 &&
    isTemplate((value as Page).template) &&
    typeof (value as Page).title === "string" &&
    (value as Page).title.length > 0 &&
    typeof (value as Page).slots === "object" &&
    (value as Page).slots !== null
  );
}

export function isPageSource(value: unknown): value is PageSource {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as PageSource).__kind === "pageSource" &&
    typeof (value as PageSource).resolve === "function"
  );
}

export class PageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PageValidationError";
  }
}

function validatePagePath(path: string): void {
  if (!path || !path.startsWith("/")) {
    throw new PageValidationError('path must start with "/"');
  }
  if (path.includes("..")) {
    throw new PageValidationError("path must not contain '..'");
  }
  if (/\.[a-zA-Z0-9]+$/.test(path)) {
    throw new PageValidationError("path must not include a file extension");
  }
}

export function createPageSource<TOptions>(def: {
  resolve(
    options: TOptions,
    ctx: RenderContext,
  ): Page[] | Promise<Page[]>;
}): (options: TOptions) => PageSource {
  if (typeof def.resolve !== "function") {
    throw new Error("createPageSource(def): resolve is required");
  }

  return (options: TOptions) => ({
    __kind: "pageSource" as const,
    resolve: (ctx) => def.resolve(options, ctx),
  });
}

export function createPage<
  Slots extends string,
  RequiredSlots extends Slots,
>(
  template: TemplateDescriptor<Slots, RequiredSlots>,
  def: {
    path: string;
    title: string;
    meta?: PageMeta;
    slots: {
      [K in RequiredSlots]: SlotContent[];
    } & Partial<Record<Exclude<Slots, RequiredSlots>, SlotContent[]>>;
  },
): Page<Slots, RequiredSlots> {
  if (!isTemplate(template)) {
    throw new PageValidationError(
      "template must be created with createTemplate()",
    );
  }

  validatePagePath(def.path);

  if (!def.title || def.title.trim().length === 0) {
    throw new PageValidationError("title is required");
  }

  const slotKeys = Object.keys(def.slots) as Slots[];
  const templateSlotNames = new Set(Object.keys(template.slots));

  for (const key of slotKeys) {
    if (!templateSlotNames.has(key)) {
      throw new PageValidationError(`unknown slot "${key}" for this template`);
    }
    const items = def.slots[key as keyof typeof def.slots];
    if (!Array.isArray(items)) {
      throw new PageValidationError(
        `slot "${key}" must be an array of modules or HTML strings`,
      );
    }
    for (const item of items) {
      if (!isSlotContent(item)) {
        throw new PageValidationError(
          `slot "${key}" contains invalid content; use imported modules or HTML strings`,
        );
      }
    }
  }

  for (const required of template.requiredSlots) {
    const items = def.slots[required as keyof typeof def.slots];
    if (!items || items.length === 0 || !slotHasContent(items)) {
      throw new PageValidationError(
        `required slot "${required}" must have at least one module or non-empty HTML string`,
      );
    }
  }

  return {
    __kind: "page" as const,
    path: def.path,
    template,
    title: def.title,
    meta: def.meta,
    slots: def.slots,
  };
}
