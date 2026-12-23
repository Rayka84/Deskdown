import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";
const js = await build({ entryPoints: ["ui/lab.js"], bundle: true, write: false, format: "iife", loader: { ".glsl": "text" }, footer: { js: "" } });
const f = (await readFile("node_modules/vazirmatn/fonts/webfonts/Vazirmatn-Regular.woff2")).toString("base64");
await mkdir("dist", { recursive: true });
await writeFile("dist/lab.html", (await readFile("ui/lab.html", "utf8"))
  .replace("/*FONT*/", () => `@font-face{font-family:Vazirmatn;src:url(data:font/woff2;base64,${f})}`)
  .replace("<!--SCRIPT-->", () => `<script>${js.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script>`));
