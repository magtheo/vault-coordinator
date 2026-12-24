#!/usr/bin/env node
// Trial 11 / Cockpit v0 — stdin/stdout wrapper around the pinned Workstreams
// projector (vendor/workstreams/workstreams-26b97da.mjs, upstream
// magtheo/workstreams@26b97da, src/workstreams.mjs).
//
// Contract (docs/agent-interface/build.md, "Prove the join offline"):
//   - one JSON object on stdin: {"issue": <GitHub issue object>,
//     "comments": [<GitHub comment objects, oldest first>]}
//   - one versioned JSON object on stdout:
//     {"schema": 1, "projector": {"repo": "magtheo/workstreams",
//      "commit": "26b97da…", "path": "src/workstreams.mjs"},
//      "projection": <project(issue, comments)>}
//   - fixed executable (the invoking process passes an absolute node path),
//     no shell, bounded input, deadline and output validation handled by the
//     calling process; never execute code fetched during a request.
//
// Any malformed input exits non-zero with a diagnostic on stderr and writes
// nothing to stdout, so the caller can never mistake a refusal for data.

import fs from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";

const MAX_INPUT_BYTES = 8 * 1024 * 1024; // 8 MiB: bounded input per the contract

const here = path.dirname(fileURLToPath(import.meta.url));
const projectorPath = path.join(here, "..", "vendor", "workstreams", "workstreams-26b97da.mjs");

function die(message) {
  process.stderr.write(`workstreams-wrapper: ${message}\n`);
  process.exit(1);
}

// Synchronous read of stdin: ESM top-level readFileSync of fd 0 is the
// reliable form across Node versions for a piped document.
const chunks = [];
const buf = Buffer.alloc(65536);
let n = 0;
while ((n = fs.readSync(0, buf)) > 0) chunks.push(buf.subarray(0, n));
const raw = Buffer.concat(chunks).toString("utf8");
if (Buffer.byteLength(raw, "utf8") > MAX_INPUT_BYTES) {
  die(`input exceeds the ${MAX_INPUT_BYTES} byte bound`);
}

let payload;
try {
  payload = JSON.parse(raw);
} catch (err) {
  die(`stdin is not valid JSON: ${err.message}`);
}
if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
  die("stdin must be a JSON object");
}
const { issue, comments } = payload;
if (issue === null || typeof issue !== "object" || Array.isArray(issue)) {
  die("payload.issue must be a GitHub issue object");
}
if (!Array.isArray(comments)) {
  die("payload.comments must be an array of GitHub comment objects");
}

const projector = await import(pathToFileURL(projectorPath).href);

if (typeof projector.project !== "function") {
  die("the pinned projector does not export project()");
}

let projection;
try {
  projection = projector.project(issue, comments);
} catch (err) {
  die(`projector raised: ${err.message}`);
}
if (projection === null || typeof projection !== "object" || Array.isArray(projection)) {
  die("projector returned a non-object projection");
}
for (const key of ["issueUrl", "title", "status", "sessions", "openAsks", "warnings", "collaborators"]) {
  if (!(key in projection)) die(`projection is missing "${key}"`);
}

process.stdout.write(
  JSON.stringify({
    schema: 1,
    projector: {
      repo: "magtheo/workstreams",
      commit: "26b97da6b28326440fe452e4e6190af734e29e96",
      path: "src/workstreams.mjs",
    },
    projection,
  }) + "\n",
);
