import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// The tests have their own packages, so the site itself needs nothing extra.
const site = path.resolve(import.meta.dirname, "../..");
const own = (name: string) => path.resolve("node_modules", name);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.join(site, "src"),
      // One copy of React for the page and the test library. Keep the versions equal to the site's.
      react: own("react"),
      "react-dom": own("react-dom"),
      "lucide-react": own("lucide-react"),
    },
  },
  server: { fs: { allow: [site, "."] } },
  test: {
    environment: "jsdom",
    include: ["*.test.{ts,tsx}"],
    // The animation library comes from the site; bundling it here makes it use the React above.
    server: { deps: { inline: ["motion", "framer-motion", "motion-dom", "motion-utils"] } },
  },
});
