import { build } from "esbuild";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

await build({
  entryPoints: [resolve(__dirname, "src/index.ts")],
  bundle: true,
  minify: true,
  outfile: resolve(__dirname, "../public/widget.js"),
  platform: "browser",
  target: ["es2018"],
  format: "iife",
});

console.log("Widget built to public/widget.js");
