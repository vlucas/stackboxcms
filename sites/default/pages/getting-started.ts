import baseTemplate from "../templates/base.template.ts";
import { createPage } from "../../../cms/pages.ts";
import blogModule from "../../../cms/modules/blog/module.ts";
import htmlModule from "../../../cms/modules/html/module.ts";

export default createPage(baseTemplate, {
  path: "/getting-started",
  title: "Getting started",
  meta: {
    description: "A quick introduction to Stackbox CMS and how agents can work with structured content.",
    ogImage: "https://example.com/og.png",
  },
  slots: {
    content: [
      '<span class="eyebrow">Guide</span>',
      "<h1>Getting started</h1>",
      "<p>A quick introduction to Stackbox CMS and how agents can work with structured content.</p>",
      blogModule({
        contentPath: "content/posts",
        pathPrefix: "/blog",
      }),
      "<p>Or pass HTML directly as a string.</p>",
    ],
    footer: [htmlModule({ html: "<p>Updated today</p>" })],
  },
});
