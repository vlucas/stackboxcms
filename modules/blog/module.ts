import { createPage } from "../../cms/pages.ts";
import { createModule } from "../../cms/modules.ts";
import htmlModule from "../html/module.ts";
import { discoverPosts } from "./posts.ts";

export default createModule<{
  contentPath: string;
  pathPrefix: string;
  enabled?: boolean;
}>({
  name: "blog",
  render({ contentPath, pathPrefix, enabled = true }, ctx) {
    if (!enabled) {
      return "";
    }

    const posts = discoverPosts({ contentPath, pathPrefix }, ctx!);

    if (posts.length === 0) {
      return "<p>No blog posts found.</p>";
    }

    const items = posts
      .map(
        (post) =>
          `<li><a href="${post.path}">${post.title}</a></li>`,
      )
      .join("");

    return `<h2>From the blog</h2><ul>${items}</ul>`;
  },
  async resolvePages({ contentPath, pathPrefix, template }, ctx) {
    const titleSuffix = ctx.site.config.titleSuffix as string;
    const posts = discoverPosts({ contentPath, pathPrefix }, ctx);

    return posts.map((post) =>
      createPage(template, {
        path: post.path,
        title: `${post.title}${titleSuffix}`,
        meta: post.description ? { description: post.description } : undefined,
        slots: {
          articleTitle: [
            htmlModule({ html: `<h1>${post.title}</h1>` }),
          ],
          articleBody: [htmlModule({ html: post.bodyHtml })],
        },
      }),
    );
  },
});
