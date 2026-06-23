import baseTemplate from "../templates/base.template.ts";
import { createPage } from "@stackbox/cms";
import blogModule from "@stackbox/cms/modules/blog";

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
    footer: ["<p>Updated today</p>"],
  },
});
