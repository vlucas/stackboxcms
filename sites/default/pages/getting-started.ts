import baseTemplate from "../templates/base.template.ts";
import { createPage } from "../../../cms/pages.ts";
import blogModule from "../../../cms/modules/blog/module.ts";
import headingModule from "../../../cms/modules/heading/module.ts";
import htmlModule from "../../../cms/modules/html/module.ts";
import site from "../site.ts";

export default createPage(baseTemplate, {
  path: "/getting-started",
  title: `Getting started${site.config.titleSuffix}`,
  meta: {
    description: "A quick introduction to Stackbox CMS and how agents can work with structured content.",
    ogImage: "https://example.com/og.png",
  },
  slots: {
    articleTitle: ['<span class="eyebrow">Guide</span>', headingModule()],
    articleBody: [
      blogModule({
        contentPath: "content/posts",
        pathPrefix: "/blog",
      }),
      htmlModule({ html: "<footer><p>Updated today</p></footer>" }),
      "<p>Or pass HTML directly as a string.</p>",
    ],
  },
});
