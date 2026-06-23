import { html } from "@hyperspan/html";
import { createTemplate } from "../../../cms/templates.ts";
import site from "../site.ts";

const styles = `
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

    main {
      display: grid;
      gap: 2rem;
    }

    @media (min-width: 36rem) {
      main.has-sidebar {
        grid-template-columns: 1fr 12rem;
        align-items: start;
      }
    }

    .content :is(h1, h2, h3) {
      margin: 0 0 0.75rem;
      line-height: 1.25;
      letter-spacing: -0.02em;
    }

    .content h1 {
      font-size: 1.75rem;
    }

    .content h2 {
      margin-top: 2rem;
      font-size: 1.15rem;
    }

    .content p {
      margin: 0 0 1rem;
    }

    .content ul {
      margin: 0 0 1rem;
      padding-left: 1.35rem;
    }

    .content li {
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

    .sidebar {
      padding: 1rem 1.1rem;
      background: var(--bg-aside);
      border: 1px solid var(--border);
      border-radius: 4px;
      font-size: 0.875rem;
    }

    .page-footer {
      margin-top: 2rem;
      font-size: 0.875rem;
      color: var(--muted);
    }

    .site-footer {
      margin-top: 3rem;
      padding-top: 1.5rem;
      border-top: 1px solid var(--border);
      font-size: 0.85rem;
      color: var(--muted);
    }
`;

export default createTemplate({
  site,
  slots: [
    { name: "content", options: { required: true, primary: true } },
    { name: "sidebar" },
    { name: "footer" },
  ],
  render({ head, site, slots }) {
    return html`<!DOCTYPE html>
<html lang="en">
<head>
  ${head ?? ""}
  <style>${html.raw(styles)}</style>
</head>
<body>
  <div class="wrap">
    <header>
      <p class="site-name">${site.config.name}</p>
    </header>

    <main class="has-sidebar">
      <div class="content">
        ${slots.content.render()}
      </div>

      <aside class="sidebar" aria-label="Sidebar">
        ${slots.sidebar.render()}
      </aside>
    </main>

    <div class="page-footer">
      ${slots.footer.render()}
    </div>

    <footer class="site-footer">
      <p>© 2026 ${site.config.name}</p>
    </footer>
  </div>
</body>
</html>`;
  },
});
