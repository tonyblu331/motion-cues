import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/react.ts"],
  dts: true,
  format: ["esm", "cjs"],
  deps: {
    neverBundle: ["motion", "react", "react-dom"],
  },
  minify: true,
  sourcemap: true,
  clean: true,
});
