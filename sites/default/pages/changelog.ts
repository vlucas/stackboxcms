import baseTemplate from "../templates/base.template.ts";
import blogModule from "../../../cms/modules/blog/module.ts";

export default blogModule.source({
  contentPath: "content/changelog",
  pathPrefix: "/changelog",
  template: baseTemplate,
});
