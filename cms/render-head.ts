import type { PageMeta } from "./pages.ts";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function metaTag(attrs: Record<string, string>): string {
  const parts = Object.entries(attrs)
    .map(([key, value]) => `${key}="${escapeHtml(value)}"`)
    .join(" ");
  return `<meta ${parts}>`;
}

function linkTag(attrs: Record<string, string>): string {
  const parts = Object.entries(attrs)
    .map(([key, value]) => `${key}="${escapeHtml(value)}"`)
    .join(" ");
  return `<link ${parts}>`;
}

export function renderStandardHead(input: {
  title: string;
  meta?: PageMeta;
}): string {
  const { title, meta = {} } = input;
  const lines: string[] = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
  ];

  if (meta.description) {
    lines.push(
      metaTag({ name: "description", content: meta.description }),
    );
  }
  if (meta.robots) {
    lines.push(metaTag({ name: "robots", content: meta.robots }));
  }
  if (meta.canonical) {
    lines.push(linkTag({ rel: "canonical", href: meta.canonical }));
  }

  const ogTitle = meta.ogTitle ?? title;
  lines.push(metaTag({ property: "og:title", content: ogTitle }));

  const ogDescription = meta.ogDescription ?? meta.description;
  if (ogDescription) {
    lines.push(
      metaTag({ property: "og:description", content: ogDescription }),
    );
  }
  if (meta.ogImage) {
    lines.push(metaTag({ property: "og:image", content: meta.ogImage }));
  }
  if (meta.twitterCard) {
    lines.push(metaTag({ name: "twitter:card", content: meta.twitterCard }));
  }

  return lines.join("\n  ");
}
