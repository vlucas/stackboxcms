import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export type TemplateSlot = {
  name: string;
  isDefault: boolean;
  index: number;
  openStart: number;
  openEnd: number;
  closeStart: number;
  closeEnd: number;
  defaultContent: string;
};

export class SlotParseError extends Error {
  readonly errors: string[];

  constructor(errors: string[]) {
    super(`Invalid template slots: ${errors.join("; ")}`);
    this.name = "SlotParseError";
    this.errors = errors;
  }
}

const SLOT_OPEN_RE = /<slot\b([^>]*)>/gi;
const SLOT_CLOSE_RE = /<\/slot\s*>/gi;

function parseSlotAttributes(attrs: string): {
  name: string | undefined;
  isDefault: boolean;
} {
  const name =
    attrs.match(/\bname\s*=\s*"([^"]*)"/i)?.[1] ??
    attrs.match(/\bname\s*=\s*'([^']*)'/i)?.[1];
  const isDefault = /\bdata-default\b/i.test(attrs);
  return { name, isDefault };
}

function findSlotClose(
  html: string,
  openEnd: number,
): { start: number; end: number } | null {
  const openRe = /<slot\b[^>]*>/gi;
  const closeRe = /<\/slot\s*>/gi;
  openRe.lastIndex = openEnd;
  closeRe.lastIndex = openEnd;

  let depth = 1;
  while (depth > 0) {
    openRe.lastIndex = closeRe.lastIndex;
    const nextOpen = openRe.exec(html);
    const nextClose = closeRe.exec(html);

    if (!nextClose) {
      return null;
    }

    if (nextOpen && nextOpen.index < nextClose.index) {
      depth++;
      closeRe.lastIndex = openRe.lastIndex;
    } else {
      depth--;
      if (depth === 0) {
        return {
          start: nextClose.index,
          end: nextClose.index + nextClose[0].length,
        };
      }
      openRe.lastIndex = closeRe.lastIndex;
    }
  }

  return null;
}

export function parseTemplateSlots(html: string): TemplateSlot[] {
  const slots: TemplateSlot[] = [];
  const validationErrors: string[] = [];

  SLOT_OPEN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = SLOT_OPEN_RE.exec(html)) !== null) {
    const attrs = match[1] ?? "";
    const { name, isDefault } = parseSlotAttributes(attrs);
    const openStart = match.index;
    const openEnd = openStart + match[0].length;
    const close = findSlotClose(html, openEnd);

    if (close === null) {
      validationErrors.push(`slot at offset ${openStart} is missing a closing </slot>`);
      continue;
    }

    const { start: closeStart, end: closeEnd } = close;
    const defaultContent = html.slice(openEnd, closeStart).trim();

    if (name === undefined) {
      validationErrors.push(`slot at offset ${openStart} is missing a name attribute`);
    } else if (name.length === 0) {
      validationErrors.push(`slot at offset ${openStart} has an empty name`);
    }

    slots.push({
      name: name ?? "",
      isDefault,
      index,
      openStart,
      openEnd,
      closeStart,
      closeEnd,
      defaultContent,
    });

    index++;
    SLOT_OPEN_RE.lastIndex = closeEnd;
    SLOT_CLOSE_RE.lastIndex = 0;
  }

  const names = slots.map((slot) => slot.name).filter((name) => name.length > 0);
  const duplicateNames = names.filter((name, i) => names.indexOf(name) !== i);
  for (const name of [...new Set(duplicateNames)]) {
    validationErrors.push(`duplicate slot name "${name}"`);
  }

  const defaultSlots = slots.filter((slot) => slot.isDefault);
  if (defaultSlots.length === 0) {
    validationErrors.push("exactly one slot must have data-default; found none");
  } else if (defaultSlots.length > 1) {
    validationErrors.push(
      `exactly one slot must have data-default; found ${defaultSlots.length} (${defaultSlots.map((s) => s.name).join(", ")})`,
    );
  }

  const headBounds = findHeadBounds(html);
  if (headBounds) {
    for (const slot of slots) {
      if (slot.openStart >= headBounds.start && slot.openStart < headBounds.end) {
        validationErrors.push(
          `slot "${slot.name}" at offset ${slot.openStart} must not appear in <head>`,
        );
      }
    }
  }

  if (validationErrors.length > 0) {
    throw new SlotParseError(validationErrors);
  }

  return slots;
}

function findHeadBounds(html: string): { start: number; end: number } | null {
  const open = html.match(/<head\b[^>]*>/i);
  const close = html.match(/<\/head\s*>/i);
  if (!open || !close || open.index === undefined || close.index === undefined) {
    return null;
  }
  return {
    start: open.index,
    end: close.index + close[0].length,
  };
}

export function parseTemplateSlotsFile(path: string): TemplateSlot[] {
  const html = readFileSync(path, "utf8");
  return parseTemplateSlots(html);
}

async function runCli(): Promise<void> {
  const arg = process.argv[2];
  let html: string;

  if (arg?.endsWith(".template.ts")) {
    const url = pathToFileURL(resolve(process.cwd(), arg)).href;
    const imported = await import(url);
    html = imported.default?.html;
    if (typeof html !== "string") {
      throw new Error(`${arg} must default-export a template descriptor with html`);
    }
  } else {
    const templatePath = resolve(
      process.cwd(),
      arg ?? "sites/default/templates/base.template.ts",
    );
    if (templatePath.endsWith(".template.ts")) {
      const url = pathToFileURL(templatePath).href;
      const imported = await import(url);
      html = imported.default?.html;
      if (typeof html !== "string") {
        throw new Error(`${templatePath} must default-export a template descriptor with html`);
      }
    } else {
      html = readFileSync(templatePath, "utf8");
    }
  }

  const slots = parseTemplateSlots(html);
  const output = slots.map(({ name, isDefault, index, defaultContent }) => ({
    index,
    name,
    isDefault,
    defaultContentLength: defaultContent.length,
    defaultContentPreview: defaultContent.slice(0, 80).replace(/\s+/g, " "),
  }));
  console.log(JSON.stringify(output, null, 2));
}

const isMain =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isMain) {
  runCli().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
