import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/react.ts"],
  dts: {
    enabled: true,
    sourcemap: false,
  },
  format: ["esm", "cjs"],
  deps: {
    neverBundle: ["motion", "react", "react-dom"],
  },
  minify: true,
  sourcemap: false,
  clean: true,
});
