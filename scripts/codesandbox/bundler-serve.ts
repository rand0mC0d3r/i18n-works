export const SERVE_MJS = `import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";

const MIME = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
};

const ROOT = process.cwd();
const server = createServer(async (req, res) => {
  const urlPath = (req.url ?? "/").split("?")[0];
  const relative = urlPath === "/" ? "index.html" : urlPath.replace(/^\\/+/, "");
  const fullPath = path.resolve(ROOT, relative);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  try {
    const data = await readFile(fullPath);
    const ext = path.extname(fullPath);
    res.writeHead(200, { "Content-Type": MIME[ext] ?? "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
});

server.listen(5173, "0.0.0.0", () => {
  console.log("Preview server listening on http://0.0.0.0:5173");
});
`;

export const BUN_SETUP_SH = `#!/usr/bin/env bash
set -e

if ! command -v bun >/dev/null 2>&1; then
  curl -fsSL https://bun.sh/install | bash
fi
export PATH="$HOME/.bun/bin:$PATH"
bun install
`;

export const BUN_SERVE_TS = `import path from "node:path";

const ROOT = process.cwd();
Bun.serve({
  async fetch(req) {
    const urlPath = new URL(req.url).pathname;
    const relative = urlPath === "/" ? "index.html" : urlPath.replace(/^\\/+/, "");
    const fullPath = path.resolve(ROOT, relative);
    if (!fullPath.startsWith(ROOT)) return new Response("Forbidden", { status: 403 });
    const file = Bun.file(fullPath);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });
    return new Response(file);
  },
  hostname: "0.0.0.0",
  port: 5173,
});
console.log("Preview server listening on http://0.0.0.0:5173");
`;
