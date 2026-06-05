import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isModule } from "./modules.ts";
import { isPage, type Page, type RenderContext } from "./pages.ts";
import type { SiteSettings } from "./site.ts";
import { PageValidationError } from "./pages.ts";
import { HEAD_PLACEHOLDER, type TemplateDescriptor } from "./templates.ts";
import { renderStandardHead } from "./render-head.ts";
import { parseTemplateSlots, type TemplateSlot } from "../parse-template-slots.ts";

export class RenderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RenderError";
  }
}

function renderSlotContent(items: unknown, ctx: RenderContext): string {
  if (!Array.isArray(items)) {
    return "";
  }

  const chunks: string[] = [];
  for (const item of items) {
    if (typeof item === "string") {
      chunks.push(item);
    } else if (isModule(item)) {
      chunks.push(item.render(ctx));
    } else {
      throw new RenderError(
        "invalid slot content; expected module or HTML string",
      );
    }
  }
  return chunks.join("");
}

function slotHasContent(items: unknown[]): boolean {
  return items.some(
    (item) =>
      isModule(item) ||
      (typeof item === "string" && item.trim().length > 0),
  );
}

function validateRequiredSlots(page: Page): void {
  for (const required of page.template.requiredSlots) {
    const items = page.slots[required as keyof typeof page.slots];
    if (!items || items.length === 0 || !slotHasContent(items)) {
      throw new PageValidationError(
        `required slot "${required}" must have at least one module or non-empty HTML string`,
      );
    }
  }
}

function resolveSlotHtml(
  slot: TemplateSlot,
  template: TemplateDescriptor,
  page: Page,
  renderedModules: Record<string, string>,
): string {
  const name = slot.name;
  const meta = template.slots[name as keyof typeof template.slots];

  if (name in renderedModules) {
    return renderedModules[name]!;
  }

  const pageModules = page.slots[name as keyof typeof page.slots];

  if (Array.isArray(pageModules)) {
    if (pageModules.length === 0) {
      return "";
    }
    throw new RenderError(`unresolved module content for slot "${name}"`);
  }

  if (meta?.required) {
    throw new PageValidationError(`required slot "${name}" has no content`);
  }

  return meta?.defaultContent ?? "";
}

function replaceSlotBlocks(html: string, slots: TemplateSlot[], contentByName: Record<string, string>): string {
  let result = html;
  const ordered = [...slots].sort((a, b) => b.openStart - a.openStart);

  for (const slot of ordered) {
    const content = contentByName[slot.name] ?? "";
    result =
      result.slice(0, slot.openStart) +
      content +
      result.slice(slot.closeEnd);
  }

  return result;
}

export async function renderPage(
  page: Page,
  projectRoot: string = process.cwd(),
  site: SiteSettings,
): Promise<string> {
  validateRequiredSlots(page);

  const ctx: RenderContext = { projectRoot, site };

  let html = page.template.html;

  if (!html.includes(HEAD_PLACEHOLDER)) {
    throw new RenderError(`template HTML missing ${HEAD_PLACEHOLDER}`);
  }

  const head = renderStandardHead({ title: page.title, meta: page.meta });
  html = html.replace(HEAD_PLACEHOLDER, head);

  const parsedSlots = parseTemplateSlots(html);
  const renderedModules: Record<string, string> = {};

  for (const slotName of Object.keys(page.slots)) {
    const modules = page.slots[slotName as keyof typeof page.slots];
    if (modules) {
      renderedModules[slotName] = renderSlotContent(modules, ctx);
    }
  }

  const contentByName: Record<string, string> = {};
  for (const slot of parsedSlots) {
    contentByName[slot.name] = resolveSlotHtml(
      slot,
      page.template,
      page,
      renderedModules,
    );
  }

  return replaceSlotBlocks(html, parsedSlots, contentByName);
}

export async function renderPageFile(
  pagePath: string,
  projectRoot: string = process.cwd(),
  site: SiteSettings,
): Promise<string> {
  const absolute = resolve(projectRoot, pagePath);
  const url = pathToFileURL(absolute).href;
  const imported = await import(url);
  const page = imported.default;

  if (!isPage(page)) {
    throw new RenderError(
      `${pagePath} must default-export a page from createPage()`,
    );
  }

  return renderPage(page, projectRoot, site);
}
