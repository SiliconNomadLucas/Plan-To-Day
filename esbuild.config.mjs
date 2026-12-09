import esbuild from "esbuild";
import process from "process";
import { builtinModules } from "node:module";

const banner = "/* GENERATED/BUNDLED FILE BY ESBUILD. Source: https://github.com/SiliconNomadLucas/Obsidian-Todo */";

const prod = process.argv[2] === "production";

const context = await esbuild.context({
  banner: { js: banner },
  entryPoints: ["main.ts"],
  bundle: true,
  external: [
    "obsidian",
    "electron",
    "@codemirror/autocomplete",
    "@codemirror/collab",
    "@codemirror/commands",
    "@codemirror/language",
    "@codemirror/lint",
    "@codemirror/search",
    "@codemirror/state",
    "@codemirror/view",
    "@lezer/common",
    "@lezer/highlight",
    "@lezer/lr",
    ...builtinModules,
  ],
  format: "cjs",
  target: "es2018",
  logLevel: "info",
  sourcemap: prod ? false : "inline",
  treeShaking: true,
  // Guide screenshots are imported from TS and inlined as data URLs, so the
  // plugin keeps working offline and needs no extra asset files on deploy.
  loader: { ".webp": "dataurl" },
  outfile: "main.js",
  minify: prod,
});

if (prod) {
  await context.rebuild();
  process.exit(0);
} else {
  await context.watch();
}


