// Mobile-friendly tables without touching every <td>: copy each column's header text into a data-label on its cells,
// so the CSS in styles/responsive.css can show "Label: value" rows when the screen is narrow.
// Applies to any table with class ad-table, tr-table or stack. Re-runs when the DOM changes (pages, filters, loads).
const SELECTOR = "table.ad-table, table.tr-table, table.stack";

export function labelTable(table) {
  const head = table.querySelector("thead tr");
  if (!head) return;
  const labels = [];
  head.querySelectorAll("th").forEach((th) => {
    const span = Number(th.getAttribute("colspan")) || 1;
    for (let i = 0; i < span; i += 1) labels.push((th.textContent || th.getAttribute("aria-label") || "").trim());
  });
  table.querySelectorAll("tbody tr").forEach((tr) => {
    let col = 0;
    tr.querySelectorAll(":scope > td, :scope > th").forEach((cell) => {
      const label = labels[col] || "";
      if (cell.getAttribute("data-label") !== label) {
        if (label) cell.setAttribute("data-label", label); else cell.removeAttribute("data-label");
      }
      col += Number(cell.getAttribute("colspan")) || 1;
    });
  });
}

export function labelAllTables(root = document) {
  root.querySelectorAll(SELECTOR).forEach(labelTable);
}

export function startStackTables() {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") return () => {};
  let queued = false;
  const run = () => { queued = false; labelAllTables(); };
  const obs = new MutationObserver(() => {
    if (queued) return;
    queued = true;
    (window.requestAnimationFrame || setTimeout)(run);
  });
  obs.observe(document.body, { childList: true, subtree: true });
  run();
  return () => obs.disconnect();
}
