import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { buildSite } from "./cms/build-site.ts";
import { urlPathToOutputFile } from "./cms/paths.ts";
import { isPage } from "./cms/pages.ts";
import { RenderError, renderPage } from "./cms/render-page.ts";
import { loadSite } from "./cms/site.ts";

function parseArgs(argv: string[]): { pagePath?: string; outPath?: string } {
  let pagePath: string | undefined;
  let outPath: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === "--out" && argv[i + 1]) {
      outPath = argv[++i];
    } else if (!arg.startsWith("-")) {
      pagePath = arg;
    }
  }

  return { pagePath, outPath };
}

async function renderSinglePage(
  pagePath: string,
  projectRoot: string,
  outPath?: string,
): Promise<void> {
  const site = await loadSite(projectRoot);
  const absolute = resolve(projectRoot, pagePath);
  const url = pathToFileURL(absolute).href;
  const imported = await import(url);
  const page = imported.default;

  if (!isPage(page)) {
    throw new RenderError(
      `${pagePath} must default-export a page from createPage()`,
    );
  }

  const html = await renderPage(page, projectRoot, site);

  if (outPath) {
    const absoluteOut = resolve(projectRoot, outPath);
    mkdirSync(dirname(absoluteOut), { recursive: true });
    writeFileSync(absoluteOut, html, "utf8");
    console.log(`Wrote ${outPath}`);
    return;
  }

  const outputFile = join("dist", urlPathToOutputFile(page.path));
  const absoluteOut = resolve(projectRoot, outputFile);
  mkdirSync(dirname(absoluteOut), { recursive: true });
  writeFileSync(absoluteOut, html, "utf8");
  console.log(`Wrote ${outputFile}`);
}

async function runCli(): Promise<void> {
  const { pagePath, outPath } = parseArgs(process.argv.slice(2));
  const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)));

  if (!pagePath) {
    await buildSite(projectRoot, "dist");
    return;
  }

  await renderSinglePage(pagePath, projectRoot, outPath);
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
