/* Smoke tests for the app shell: manifest, service worker, markup wiring.
   Run with: cd /c/dev/long-chart && node --test test/shell.test.js */
"use strict";

const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const root = __dirname + "/..";
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

test("index.html wires up manifest, favicon and theme colour", () => {
  const html = read("index.html");
  assert.ok(html.includes('rel="manifest"'), "manifest link");
  assert.ok(html.includes('href="manifest.webmanifest"'), "manifest href");
  assert.ok(html.includes('href="favicon.svg"'), "favicon link");
  assert.ok(html.includes('name="theme-color"'), "theme colour meta");
});

test("manifest is valid JSON with required install fields", () => {
  const m = JSON.parse(read("manifest.webmanifest"));
  assert.ok(m.name && m.short_name, "has name fields");
  assert.ok(m.start_url, "has start_url");
  assert.strictEqual(m.display, "standalone", "standalone mode");
  assert.ok(Array.isArray(m.icons) && m.icons.length > 0, "has icons");
  for (const icon of m.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), "icon exists: " + icon.src);
  }
});

test("service worker caches the app shell and handles offline", () => {
  const sw = read("sw.js");
  for (const file of ["./index.html", "./styles.css", "./app.js", "./favicon.svg", "./manifest.webmanifest"]) {
    assert.ok(sw.includes(file), "sw caches " + file);
    assert.ok(fs.existsSync(path.join(root, file.replace("./", ""))), "shell file exists: " + file);
  }
  assert.ok(sw.includes('addEventListener("install"'), "install handler");
  assert.ok(sw.includes('addEventListener("fetch"'), "fetch handler");
  assert.ok(sw.includes('caches.match("./index.html")'), "offline navigation fallback");
});

test("app.js is valid, persists data, and registers the service worker", () => {
  const js = read("app.js");
  new Function(js); // syntax check
  assert.ok(js.includes("localStorage.setItem"), "saves to localStorage");
  assert.ok(js.includes("localStorage.getItem"), "loads from localStorage");
  assert.ok(js.includes('navigator.serviceWorker.register("sw.js")'), "registers SW");
});

test("core UI element IDs exist in markup", () => {
  const html = read("index.html");
  const needed = ["todo-form", "todo-list", "horizon-list", "board-grid", "chart-svg", "archive-list", "saved-indicator", "chart-list"];
  for (const id of needed) assert.ok(html.includes('id="' + id + '"'), "has #" + id);
});

test("core loop behaviour is implemented in app.js", () => {
  const js = read("app.js");
  assert.ok(js.includes("state.todos.unshift"), "add waypoint");
  assert.ok(js.includes("t.done = check.checked"), "complete waypoint");
  assert.ok(js.includes("state.archived.unshift(t)"), "archive waypoint");
  assert.ok(js.includes('startEdit(li, span, t)'), "edit waypoint");
  assert.ok(js.includes("state.horizons[String(y)]"), "horizon goal + progress");
  assert.ok(js.includes("state.pins.unshift"), "add pin");
  assert.ok(js.includes("todo-due"), "due date field");
  assert.ok(js.includes("renderReview"), "weekly review view");
  assert.ok(js.includes('"review"'), "review tab/shortcut");
  assert.ok(js.includes("normalizeHorizons"), "horizon migration to goal lists");
  assert.ok(js.includes("primaryGoal"), "primary goal drives chart arc");
  assert.ok(js.includes("goalYear"), "waypoint-to-horizon link");
});
