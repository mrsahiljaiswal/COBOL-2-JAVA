"use strict";

const { readState, commit } = require("./store");

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function readBody(req) {
  if (Buffer.isBuffer(req.body)) {
    try {
      const raw = req.body.toString("utf8");
      return Promise.resolve(raw ? JSON.parse(raw) : {});
    } catch (error) {
      return Promise.reject(error);
    }
  }
  if (req.body && typeof req.body === "object") {
    return Promise.resolve(req.body);
  }
  if (typeof req.body === "string") {
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch (error) {
      return Promise.reject(error);
    }
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new Error("Body too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
    if (req.readableEnded) resolve({});
  });
}

async function handle(req, res) {
  const url = String(req.url || "").split("?")[0];
  try {
    if (req.method === "GET" && url === "/api/state") {
      sendJson(res, 200, await readState());
      return;
    }
    if (req.method === "POST" && url.startsWith("/api/")) {
      const body = await readBody(req);
      const result = await commit(url, body);
      sendJson(res, result.status, result.body || { error: result.error });
      return;
    }
    sendJson(res, 405, { error: "Method not allowed" });
  } catch (error) {
    sendJson(res, 500, { error: "Could not save that change." });
  }
}

module.exports = { handle, sendJson, readBody };
