// Serves dist/ so the demo (/) and the settings page (/settings.html) open in a browser.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
const port = +(process.env.PORT ?? 5173);
createServer(async (q, r) => {
  const name = new URL(q.url, "http://x").pathname.slice(1) || "index.html";
  if (!/^\w+\.html$/.test(name)) return r.writeHead(404).end();
  try { r.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }).end(await readFile(`dist/${name}`)); }
  catch { r.writeHead(404).end("run: npm run build"); }
}).listen(port, "0.0.0.0", () => console.log(`http://localhost:${port}`));
