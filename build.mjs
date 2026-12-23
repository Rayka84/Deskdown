// Bundles every page into one self-contained HTML file. No framework, no runtime dependency.
import { build } from "esbuild";
import { readFile, writeFile, mkdir } from "node:fs/promises";

const font = async (w) => (await readFile(`node_modules/vazirmatn/fonts/webfonts/Vazirmatn-${w}.woff2`)).toString("base64");
const faces = (await Promise.all([["Regular", 400], ["Bold", 700]].map(async ([f, w]) =>
  `@font-face{font-family:Vazirmatn;font-weight:${w};src:url(data:font/woff2;base64,${await font(f)}) format("woff2")}`))).join("");

const base = await readFile("ui/base.css", "utf8");

async function page(name, out) {
  const js = await build({
    entryPoints: [`ui/${name}.js`], bundle: true, write: false, format: "esm", target: "es2022",
    minify: !process.argv.includes("--dev"), loader: { ".glsl": "text", ".webp": "dataurl", ".css": "text" }, logLevel: "warning",
  });
  const html = (await readFile(`ui/${name}.html`, "utf8"))
    .replace("/*FONT*/", () => faces)
    .replace("/*BASE*/", () => base)
    .replace("<!--SCRIPT-->", () => `<script type="module">${js.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script>`);
  await writeFile(out, html);
}
await mkdir("dist", { recursive: true });
await Promise.all([page("wallpaper", "dist/wallpaper.html"), page("settings", "dist/settings.html"), page("demo", "dist/index.html")]);
await writeFile("Deskdown-demo.html", await readFile("dist/index.html"));
