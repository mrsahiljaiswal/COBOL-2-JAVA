"use strict";

const fs = require("fs");
const path = require("path");
const { initialState } = require("../seed");
const { applyMutation } = require("./mutate");

const STATE_PATH = path.join(__dirname, "..", "data", "project-state.json");
const BLOB_PATH = "project-state.json";

function useBlob() {
  return Boolean(process.env.VERCEL || process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

function normalize(state) {
  if (!state || typeof state !== "object") return initialState();
  if (!Array.isArray(state.resources)) state.resources = [];
  return state;
}

function readFileState() {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  if (!fs.existsSync(STATE_PATH)) {
    fs.writeFileSync(STATE_PATH, JSON.stringify(initialState(), null, 2));
  }
  return { state: normalize(JSON.parse(fs.readFileSync(STATE_PATH, "utf8"))), etag: null };
}

function writeFileState(state) {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
}

function isConflict(error) {
  return Boolean(
    error &&
    (error.name === "BlobPreconditionFailedError" || error.statusCode === 412 || /precondition/i.test(error.message || ""))
  );
}

async function readBlobState() {
  const { get, put } = await import("@vercel/blob");
  const result = await get(BLOB_PATH, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) {
    const state = initialState();
    await put(BLOB_PATH, JSON.stringify(state), {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return { state, etag: null };
  }
  const text = await new Response(result.stream).text();
  return { state: normalize(JSON.parse(text)), etag: result.blob && result.blob.etag };
}

async function writeBlobState(state, etag) {
  const { put } = await import("@vercel/blob");
  const options = {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  };
  if (etag) options.ifMatch = etag;
  await put(BLOB_PATH, JSON.stringify(state), options);
}

async function load() {
  if (useBlob()) return readBlobState();
  return readFileState();
}

async function save(state, etag) {
  if (useBlob()) return writeBlobState(state, etag);
  writeFileState(state);
}

async function readState() {
  const loaded = await load();
  return loaded.state;
}

async function commit(url, body) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const loaded = await load();
    const rejected = applyMutation(loaded.state, url, body);
    if (rejected) return rejected;
    try {
      await save(loaded.state, loaded.etag);
      return { status: 200, body: loaded.state };
    } catch (error) {
      if (isConflict(error) && attempt < 4) continue;
      throw error;
    }
  }
  return { error: "Could not save that change. Try again.", status: 409 };
}

module.exports = { readState, commit, useBlob };
