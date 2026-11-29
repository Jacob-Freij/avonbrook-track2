/* report.js — renders the full-run report from data/report.json (derived values only). */
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function boot() {
  const R = await fetch("./data/report.json").then(r => r.json());
  const h = R.headline;
  $("#gen").textContent = `Generated ${R.generated_utc.replace("T", " ").slice(0, 16)} UTC.`;
  const stat = (n, l, hot) => `<span style="display:flex;flex-direction:column"><b class="mono" style="font-size:26px;${hot ? "color:#A3471A" : ""}">${n}</b><span class="note">${l}</span></span>`;
  $("#stats").innerHTML =
    stat(h.files_read, "files read") +
    stat(h.records, "records extracted") +
    stat(h.ocr_scans, "scans + photos OCR'd") +
    stat(h.checks, "discrepancy checks fired", true) +
    stat(h.links, "evidence links on output pages") +
    (h.rejected ? stat(h.rejected, "records rejected — shown, not silently fixed", true) : "");

  $("#checks").innerHTML = R.checks.map(c => `
    <div class="todo-row">
      <span class="tt">
        <b>${esc(c.id)} · ${esc(c.title)}</b>
        <span>${esc(c.finding)}</span>
        <span class="note">fix: ${esc(c.action)}</span>
        ${c.parts?.length ? `<span class="note mono">parts: ${esc(c.parts.join(", "))}</span>` : ""}
      </span>
      <span class="tagline ${c.severity === "high" ? "high" : "medium"}">${esc(c.severity)}</span>
    </div>`).join("");

  $("#tot").textContent = R.collections.reduce((a, c) => a + c.n, 0);
  $("#colls").innerHTML = R.collections.map(c => `
    <details style="border-bottom:1px solid var(--line)">
      <summary style="display:flex;justify-content:space-between;gap:12px;padding:13px 20px;cursor:pointer;align-items:center">
        <span style="font-weight:700">${esc(c.label)}</span>
        <span class="tagline medium">${c.n}</span>
      </summary>
      <div style="padding:0 12px 14px">
        ${c.records.map(r => `
        <div class="todo-row" style="flex-direction:column;align-items:stretch;gap:4px">
          <span style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">
            <b class="mono" style="font-size:12.5px">${esc(r.k)}</b>
            <span style="display:flex;gap:6px;align-items:center">
              ${r.lang === "fr" ? `<span class="tagline medium">FR</span>` : ""}
              ${r.verified ? `<span class="tagline" style="background:#EAF5EA;color:#2E6F35;border-color:#B9DCBB">verified</span>` : `<span class="tagline">pending</span>`}
              ${r.conf ? `<span class="note mono">conf ${r.conf}</span>` : ""}
            </span>
          </span>
          <span class="note" style="font-size:12px">${Object.entries(r.fields).slice(0, 6).map(([k, v]) => `<b>${esc(k)}</b> ${esc(v)}`).join(" · ")}</span>
          ${r.notes?.length ? `<span class="note" style="font-size:11.5px">note: ${esc(r.notes.join(" | "))}</span>` : ""}
          <span class="note mono" style="font-size:11px">source: ${esc(r.src)}${r.page ? ` p.${r.page}` : ""}${r.method ? ` · ${esc(r.method)}` : ""}</span>
        </div>`).join("")}
      </div>
    </details>`).join("");
}
function $(s) { return document.querySelector(s); }
boot();
