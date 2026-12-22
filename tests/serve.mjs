/**
 * Sirve la versión compilada bajo /LExtintor/, igual que GitHub Pages. (El
 * plugin de archivo único deja la base en "./" y `vite preview` no la respeta.)
 * Uso: node tests/serve.mjs [carpeta] [puerto]
 */
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const [folder = "dist", port = "4173"] = process.argv.slice(2);
const root = resolve(folder);
const BASE = "/LExtintor/";
const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json",
  ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon",
};

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  const file = path.startsWith(BASE) ? join(root, normalize(`/${path.slice(BASE.length) || "index.html"}`)) : "";
  if (!file || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
}).listen(Number(port), "127.0.0.1");
