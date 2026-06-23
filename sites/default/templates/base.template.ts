import { createTemplate } from "../../../cms/templates.ts";
import site from "../site.ts";

const styles = `
    slot {
      display: contents;
    }

    :root {
      --text: #1a1a1a;
      --muted: #555;
      --border: #e0e0e0;
      --bg-aside: #f6f6f6;
      --link: #0b57d0;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      font-family: system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 1rem;
      line-height: 1.6;
      color: var(--text);
      background: #fff;
    }

    .wrap {
      max-width: 42rem;
      margin: 0 auto;
      padding: 1.5rem 1.25rem 3rem;
    }

    header {
      padding-bottom: 1.5rem;
      margin-bottom: 2rem;
      border-bottom: 1px solid var(--border);
    }

    header .site-name {
      margin: 0;
      font-size: 1.25rem;
      font-weight: 600;
      letter-spacing: -0.02em;
    }

    header .tagline {
      margin: 0.35rem 0 0;
      font-size: 0.95rem;
      color: var(--muted);
    }

    main {
      display: grid;
      gap: 2rem;
    }

    @media (min-width: 36rem) {
      main.has-aside {
        grid-template-columns: 1fr 12rem;
        align-items: start;
      }
    }

    article h1 {
      margin: 0 0 0.75rem;
      font-size: 1.75rem;
      line-height: 1.25;
      letter-spacing: -0.02em;
    }

    article .lede {
      margin: 0 0 1.5rem;
      font-size: 1.1rem;
      color: var(--muted);
    }

    article h2 {
      margin: 2rem 0 0.75rem;
      font-size: 1.15rem;
    }

    article p {
      margin: 0 0 1rem;
    }

    article ul {
      margin: 0 0 1rem;
      padding-left: 1.35rem;
    }

    article li {
      margin-bottom: 0.35rem;
    }

    a {
      color: var(--link);
      text-decoration: underline;
      text-underline-offset: 2px;
    }

    a:hover {
      text-decoration-thickness: 2px;
    }

    aside {
      padding: 1rem 1.1rem;
      background: var(--bg-aside);
      border: 1px solid var(--border);
      border-radius: 4px;
      font-size: 0.875rem;
    }

    aside h2 {
      margin: 0 0 0.75rem;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
    }

    aside dl {
      margin: 0;
    }

    aside dt {
      margin: 0.75rem 0 0.15rem;
      font-weight: 600;
      color: var(--muted);
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    aside dt:first-of-type {
      margin-top: 0;
    }

    aside dd {
      margin: 0;
    }

    aside .tags {
      list-style: none;
      padding: 0;
      margin: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 0.35rem;
    }

    aside .tags li {
      padding: 0.15rem 0.5rem;
      background: #fff;
      border: 1px solid var(--border);
      border-radius: 3px;
      font-size: 0.8rem;
    }

    footer {
      margin-top: 3rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--border);
      font-size: 0.85rem;
      color: var(--muted);
    }
`;

export default createTemplate((t) =>
  t
    .slot("siteName", {
      defaultContent: `<p class="site-name">${site.config.name}</p>`,
    })
    .slot("tagline", {
      defaultContent: `<p class="tagline">Content management built for humans and AI agents.</p>`,
    })
    .slot("articleTitle", { required: true })
    .slot("articleLede", {
      defaultContent: `<p class="lede">
          Stackbox CMS stores content in a structured form so agents can read, summarize,
          and update pages without guessing at layout or meaning.
        </p>`,
    })
    .slot("articleBody", {
      defaultContent: `<h2>Why structure matters</h2>
        <p>
          Plain HTML is fine for browsers, but agents work better when landmarks, metadata,
          and content types are explicit. This base template uses slots to mark editable
          regions with default content agents and tools can read or replace.
        </p>

        <h2>What to do next</h2>
        <p>When you extend the project, typical steps look like this:</p>
        <ul>
          <li>Define a content model (title, body, tags, dates).</li>
          <li>Wire a render step that fills slots from stored data.</li>
          <li>Expose a read API or MCP tools so agents can list and fetch pages safely.</li>
        </ul>

        <h2>Editing this page</h2>
        <p>
          Pages wire modules into template slots via <code>createPage()</code>.
          Each <code>&lt;slot name=""&gt;</code> marks an editable region; exactly one slot
          carries <code>data-default</code>.
        </p>`,
      default: true,
    })
    .slot("author", { defaultContent: `<dd>Stackbox Team</dd>` })
    .slot("published", {
      defaultContent: `<dd><time datetime="2026-06-04">June 4, 2026</time></dd>`,
    })
    .slot("updated", {
      defaultContent: `<dd><time datetime="2026-06-04">June 4, 2026</time></dd>`,
    })
    .slot("tags", {
      defaultContent: `<ul class="tags">
              <li>getting-started</li>
              <li>agents</li>
              <li>cms</li>
            </ul>`,
    })
    .html(
      ({
        __head,
        siteName,
        tagline,
        articleTitle,
        articleLede,
        articleBody,
        author,
        published,
        updated,
        tags,
      }) => `<!DOCTYPE html>
<html lang="en">
<head>
  ${__head}
  <style>${styles}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      ${siteName}
      ${tagline}
    </header>

    <main class="has-aside">
      <article
        data-content-type="article"
        data-slug="getting-started"
      >
        ${articleTitle}
        ${articleLede}
        ${articleBody}
      </article>

      <aside aria-label="Article metadata">
        <h2>Metadata</h2>
        <dl>
          <dt>Author</dt>
          ${author}
          <dt>Published</dt>
          ${published}
          <dt>Updated</dt>
          ${updated}
          <dt>Tags</dt>
          <dd>
            ${tags}
          </dd>
        </dl>
      </aside>
    </main>

    <footer>
      <p>© 2026 Stackbox CMS · Template: <code>templates/base.template.ts</code></p>
    </footer>
  </div>
</body>
</html>`,
    ),
);
