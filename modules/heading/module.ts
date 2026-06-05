import { createModule } from "../../cms/modules.ts";

export default createModule({
  name: "heading",
  render(_options: undefined) {
    return "<h1>Getting started</h1>";
  },
});
