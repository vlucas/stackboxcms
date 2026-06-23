import { createModule } from "../../modules.ts";

export default createModule<{ html: string }>({
  name: "html",
  render({ html }) {
    return html;
  },
});
