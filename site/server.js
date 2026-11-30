"use strict";

const fs = require("fs");
const http = require("http");
const path = require("path");
const { handle } = require("./lib/http");
const { readState } = require("./lib/store");

const ROOT = path.join(__dirname, "public");
const PORT = Number(process.env.PORT) || 4731;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
};

function resolveStatic(urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0]);
  if (rel === "/" || rel === "") return path.join(ROOT, "index.html");
  rel = rel.replace(/^[/\\]+/, "");
  if (rel.endsWith("/") || rel.endsWith("\\")) rel += "index.html";
  if (rel.includes("\0")) return null;
  const file = path.resolve(ROOT, rel);
  const root = path.resolve(ROOT);
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  return file;
}

function serveStatic(req, res) {
  const file = resolveStatic(req.url);
  if (!file) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }
  fs.readFile(file, (error, data) => {
    if (error) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const type = TYPES[path.extname(file)] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  if (url.startsWith("/api/")) {
    handle(req, res);
    return;
  }
  if (req.method === "GET") {
    serveStatic(req, res);
    return;
  }
  res.writeHead(405);
  res.end("Method not allowed");
});

if (require.main === module) {
  readState()
    .then(() => {
      server.listen(PORT, () => {
        const address = server.address();
        console.log("COBOL to Java lab is running at http://localhost:" + address.port);
      });
    })
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
