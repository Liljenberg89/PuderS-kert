// Statisk server för det förrenderade bygget, med samma beteende som en statisk värd:
// /x → /x/index.html, okänd sökväg → 404/index.html med status 404. Används av e2e.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../build/client/", import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".data": "text/x-script",
};

function resolve(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const file = path.normalize(path.join(root, decoded));
  if (!file.startsWith(root)) return null;
  if (existsSync(file) && statSync(file).isFile()) return file;
  const index = path.join(file, "index.html");
  return existsSync(index) ? index : null;
}

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? "/", "http://localhost");
  const file = resolve(pathname);
  const status = file ? 200 : 404;
  const served = file ?? path.join(root, "404", "index.html");
  res.writeHead(status, {
    "Content-Type": types[path.extname(served)] ?? "application/octet-stream",
  });
  createReadStream(served)
    .on("error", () => res.destroy())
    .pipe(res);
}).listen(port, () => console.log(`http://localhost:${port}`));
