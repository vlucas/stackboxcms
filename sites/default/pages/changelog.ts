import baseTemplate from "../templates/base.template.ts";
import blogModule from "@stackbox/cms/modules/blog";

export default blogModule.source({
  contentPath: "content/changelog",
  pathPrefix: "/changelog",
  template: baseTemplate,
});
