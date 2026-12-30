const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const source = fs.readFileSync("app-runtime.js", "utf8");

function createRuntime(activePage = "home", rootAvailable = true) {
  const calls = [];
  const mount = { innerHTML: "" };
  const context = {
    document: {
      getElementById(id) {
        assert.equal(id, "root");
        return rootAvailable ? mount : null;
      }
    },
    activePage,
    renderTopbar() { calls.push("topbar"); return "<header>topbar</header>"; },
    renderNav() { calls.push("nav"); return "<nav>nav</nav>"; },
    renderHome() { calls.push("home"); },
    renderIncome() { calls.push("income"); },
    renderExpenses() { calls.push("expenses"); },
    renderGoals() { calls.push("goals"); },
    renderHistory() { calls.push("history"); },
    renderAnalytics() { calls.push("analytics"); },
    renderSettings() { calls.push("settings"); },
    bindNav() { calls.push("bindNav"); },
    bindTransactionDeletes() { calls.push("bindTransactionDeletes"); }
  };

  vm.runInNewContext(source, context, { filename: "app-runtime.js" });
  return { context, calls, mount };
}

test("app runtime publishes the legacy render entry point", () => {
  const { context } = createRuntime();
  assert.equal(typeof context.render, "function");
});

test("dispatcher renders each canonical route and binds deletes after page content", () => {
  const routes = {
    home: "home",
    income: "income",
    expenses: "expenses",
    goals: "goals",
    history: "history",
    analytics: "analytics",
    settings: "settings"
  };

  for (const [route, expectedRenderer] of Object.entries(routes)) {
    const { context, calls, mount } = createRuntime(route);
    context.render();

    assert.match(mount.innerHTML, /<main id="page"><\/main>/);
    assert.deepEqual(calls, [
      "topbar",
      "nav",
      "bindNav",
      expectedRenderer,
      "bindTransactionDeletes"
    ], route + " must preserve mount, navigation, render and post-render binding order");
  }
});

test("unknown routes fall back to Home", () => {
  const { context, calls } = createRuntime("unknown-route");
  context.render();
  assert.deepEqual(calls, [
    "topbar",
    "nav",
    "bindNav",
    "home",
    "bindTransactionDeletes"
  ]);
});

test("missing root mount fails closed before invoking UI providers", () => {
  const { context, calls } = createRuntime("home", false);
  assert.throws(() => context.render(), /ARISE root mount is missing/);
  assert.deepEqual(calls, []);
});
