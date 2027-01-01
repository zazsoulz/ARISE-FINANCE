const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const shell = fs.readFileSync("app-shell.html", "utf8");
const loader = fs.readFileSync("index.html", "utf8");
const runtime = fs.readFileSync("app-runtime.js", "utf8");

const startMarker = "/* =========================================================\n   PAGE RENDER\n========================================================= */";
const endMarker = "/* =========================================================\n   KEYBOARD / ESC\n========================================================= */";

function stripDispatcher(source) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker);
  assert.ok(start >= 0, "legacy page-dispatch start boundary is missing");
  assert.ok(end > start, "legacy page-dispatch end boundary is missing");
  return source.slice(0, start) +
    "/* Root mount and page dispatch are provided by app-runtime.js. */\n\n" +
    source.slice(end);
}

test("legacy shell dispatcher is still present only as an explicit retirement candidate", () => {
  assert.ok(shell.includes(startMarker), "expected the historical PAGE RENDER block to remain traceable");
  assert.ok(shell.includes(endMarker), "expected the keyboard boundary to remain traceable");
  assert.match(shell, /function\s+render\s*\(/, "legacy dispatcher source unexpectedly changed; re-trace before cleanup");
});

test("production loader removes the complete legacy dispatcher block before document execution", () => {
  assert.ok(loader.includes("const dispatcherStartMarker=" + JSON.stringify(startMarker)));
  assert.ok(loader.includes("const dispatcherEndMarker=" + JSON.stringify(endMarker)));
  const effectiveShell = stripDispatcher(shell);
  assert.doesNotMatch(effectiveShell, /function\s+render\s*\(/);
  assert.ok(loader.lastIndexOf("./navigation-compat.js") < loader.lastIndexOf("./app-runtime.js"), "navigation compatibility provider must load before the dispatcher");
  assert.ok(effectiveShell.includes("KEYBOARD / ESC"), "keyboard and Escape handling must remain after dispatcher removal");
});

test("canonical runtime loads after UI providers and before financial bootstrap", () => {
  const runtimeIndex = loader.lastIndexOf("./app-runtime.js");
  const bootstrapIndex = loader.lastIndexOf("./financial-bootstrap.js");
  assert.ok(runtimeIndex >= 0, "app-runtime.js is missing from the production runtime manifest");
  assert.ok(bootstrapIndex > runtimeIndex, "financial bootstrap must execute after app-runtime.js");
  assert.ok(runtime.includes("root.render = render"), "canonical runtime must publish the render entry point");
});
