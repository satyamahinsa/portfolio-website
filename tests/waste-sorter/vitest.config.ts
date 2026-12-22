import path from "node:path";
import { defineConfig } from "vitest/config";
import { SITE_DIR } from "./site.mjs";

// The tests have their own packages, but React must be the copy that the page uses.
const from = (name: string) => path.join(SITE_DIR, "node_modules", name);

export default defineConfig({
  resolve: { alias: { "@": path.join(SITE_DIR, "src"), react: from("react"), "react-dom": from("react-dom") } },
  server: { fs: { allow: [SITE_DIR, "."] } },
  test: { include: ["*.test.ts"] },
});
