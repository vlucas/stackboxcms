import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { urlPathToOutputFile } from "./paths.ts";
import { isPage, isPageSource, type Page, type RenderContext } from "./pages.ts";
import { renderPage } from "./render-page.ts";
import { loadSite, type SiteSettings } from "./site.ts";

export class BuildError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BuildError";
  }
}

function findPageFiles(pagesDir: string): string[] {
  const results: string[] = [];

  for (const entry of readdirSync(pagesDir)) {
    const full = join(pagesDir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...findPageFiles(full));
    } else if (entry.endsWith(".ts")) {
      results.push(full);
    }
  }

  return results;
}

async function loadPagesFromEntry(
  entryPath: string,
  ctx: RenderContext,
): Promise<Page[]> {
  const url = pathToFileURL(entryPath).href;
  const imported = await import(url);
  const exported = imported.default;

  if (isPage(exported)) {
    return [exported];
  }

  if (isPageSource(exported)) {
    return exported.resolve(ctx);
  }

  const relativePath = relative(ctx.projectRoot, entryPath);
  throw new BuildError(
    `${relativePath} must default-export a Page or PageSource`,
  );
}

function assertUniquePaths(pages: Page[]): void {
  const seen = new Map<string, string>();

  for (const page of pages) {
    const existing = seen.get(page.path);
    if (existing) {
      throw new BuildError(
        `duplicate page path "${page.path}" (${existing} and another entry)`,
      );
    }
    seen.set(page.path, page.title);
  }
}

export type BuiltPage = {
  path: string;
  outputFile: string;
};

export async function collectPages(
  projectRoot: string,
  site: SiteSettings,
): Promise<Page[]> {
  const ctx: RenderContext = { projectRoot, site };
  const pagesDir = resolve(projectRoot, "pages");
  const entries = findPageFiles(pagesDir);
  const pages: Page[] = [];

  for (const entryPath of entries) {
    const entryPages = await loadPagesFromEntry(entryPath, ctx);
    pages.push(...entryPages);
  }

  assertUniquePaths(pages);
  return pages;
}

export async function buildSite(
  projectRoot: string,
  outDir = "dist",
): Promise<BuiltPage[]> {
  const site = await loadSite(projectRoot);
  const pages = await collectPages(projectRoot, site);
  const absoluteOutDir = resolve(projectRoot, outDir);
  const built: BuiltPage[] = [];

  for (const page of pages) {
    const html = await renderPage(page, projectRoot, site);
    const outputFile = urlPathToOutputFile(page.path);
    const absolute = resolve(absoluteOutDir, outputFile);

    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, html, "utf8");
    built.push({ path: page.path, outputFile });
    console.log(`Wrote ${join(outDir, outputFile)}`);
  }

  return built;
}
