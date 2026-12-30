/* ARISE root mount and page dispatcher.
 * Loaded as a classic script after all screen providers and before financial bootstrap.
 * The legacy global render() contract is intentionally preserved.
 */
(function (root) {
  function render() {
    const mount = document.getElementById("root");
    if (!mount) {
      throw new Error("ARISE root mount is missing.");
    }

    mount.innerHTML = `
      <div class="app">
        <div class="shell">
          ${renderTopbar()}
          ${renderNav()}
          <main id="page"></main>
        </div>
      </div>
    `;

    bindNav();

    const pages = {
      home: renderHome,
      income: renderIncome,
      expenses: renderExpenses,
      goals: renderGoals,
      history: renderHistory,
      analytics: renderAnalytics,
      settings: renderSettings
    };

    const renderer = pages[activePage] || renderHome;
    renderer();
    bindTransactionDeletes();
  }

  root.render = render;
})(globalThis);
