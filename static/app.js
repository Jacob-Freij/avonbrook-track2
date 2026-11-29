/* Avonbrook pipeline web app - vanilla JS, no build step. */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let reviewer = localStorage.getItem("avb-reviewer") || "";

function askName() {
  if (!reviewer) {
    reviewer = prompt("Your name (used on verification records):") || "reviewer";
    localStorage.setItem("avb-reviewer", reviewer);
  }
  return reviewer;
}

async function api(path, opts) {
  const r = await fetch(path, opts);
  return r.json();
}

async function loadState() {
  const s = await api("/api/state");
  const bits = [];
  for (const [k, v] of Object.entries(s.collections || {})) bits.push(`${k}: ${v}`);
  $("#state-line").textContent =
    `Collections: ${bits.join(" · ")} — discrepancies flagged: ${s.discrepancies} — human-approved: ${s.verified_count} — LLM: ${s.llm}`;
  $("#here").textContent = s.here || "";
  const sel = $("#kind");
  sel.innerHTML = Object.keys(s.collections || {})
    .sort().map(k => `<option value="${esc(k)}">${esc(k)} (${s.collections[k]})</option>`).join("");
  if (sel.value) loadCollection();
}

async function loadCollection() {
  const kind = $("#kind").value;
  const f = $("#filter").value.trim().toLowerCase();
  const recs = await api(`/api/collection/${encodeURIComponent(kind)}`);
  const list = recs.filter(r => !f || JSON.stringify(r).toLowerCase().includes(f));
  $("#count").textContent = `${list.length} / ${recs.length} shown`;
  $("#records").innerHTML = list.slice(0, 200).map(r => {
    const keyFields = {
      invoice: `doc ${esc(r.doc_no) ?? "—"}`, purchase_order: `PO ${esc(r.po_no) ?? "—"}`,
      bom_line: `${esc(r.input_pn)} → ${esc(r.parent)}`, tracker_input: esc(r.input_pn),
      cert: esc(r.cert_type), email: esc(r.subject || ""), edi_doc: esc(r.po_no),
      mill_cert: `heat ${esc(r.heat_no)}`, ap_entry: esc(r.reference || ""),
      dpp_draft_row: esc(r.field_label), cost_row: esc(r.part), sec232_row: esc(r.part),
    }[r.kind] || "";
    return `
    <div class="rec">
      <div class="topline"><b>${esc(keyFields)}</b><span class="conf">conf ${esc(r.confidence)} · ${esc(r.extraction_method)}</span></div>
      <div class="src">${esc(r.source)}</div>
      <div class="foot">
        <label class="verify ${r.verified ? "verified" : ""}">
          <input type="checkbox" ${r.verified ? "checked" : ""} onchange="toggleVerify(this,'${esc(r.verify_key)}')"> ${r.verified ? "verified" : "mark verified"}
        </label>
        <a class="src" href="/demo/evidence/${esc(bucket(r.source))}/${esc(r.source.split('#')[0])}" target="_blank">open source</a>
      </div>
    </div>`;
  }).join("") || `<div class="meta">no records match</div>`;
}

function bucket(src) {
  // mirror of the triage bucket map: route the demo evidence link by top folder
  const p = String(src);
  if (p.startsWith("06_Quality") || p.startsWith("ty/")) return "02_TRACK3_QUALITY";
  if (p.startsWith("01_Company/") || p.startsWith("02_Sales/customer") || !p.includes("/")) return "04_CONTEXT_SUPPORT";
  return "01_CORE_TRACK2";
}

async function toggleVerify(el, key) {
  const name = askName();
  const verified = el.checked;
  const res = await api("/api/verify", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, verified, by: name })
  });
  if (res.ok) {
    el.parentElement.classList.toggle("verified", verified);
    el.parentElement.childNodes[el.parentElement.childNodes.length - 1].textContent = verified ? "verified" : "mark verified";
    loadState();
  }
}

async function classifyFiles(files) {
  if (!files || !files.length) return;
  askName();
  const fd = new FormData();
  for (const f of files) fd.append("files", f, f.name);
  $("#results").innerHTML = `<div class="meta">analyzing ${files.length} file(s)…</div>`;
  const res = await api("/api/classify", { method: "POST", body: fd });
  if (res.error) { $("#results").innerHTML = `<div class="err">${esc(res.error)}</div>`; return; }
  $("#results").innerHTML = res.map(r => {
    if (r.error) return `<div class="err">${esc(r.name)}: ${esc(r.error)}</div>`;
    const chips = [
      r.category && `<span class="chip ${String(r.category).match(/PII|noise|image|unreadable/i) ? (String(r.category).match(/PII/i) ? "bad" : "noise") : "t2"}">${esc(r.category)}</span>`,
      r.category === "quality document (Track 3)" ? `<span class="chip t3">Track 3</span>` : (r.category && !/PII|noise|other/i.test(r.category) ? `<span class="chip t2">Track 2</span>` : ""),
      ...(r.tags || []).filter(t => t !== "pii" && t !== "noise").map(t => `<span class="chip">${esc(t)}</span>`),
      r.duplicate_of ? `<span class="chip warn">duplicate of ${esc(r.duplicate_of[0])}</span>` : "",
      r.needs_ocr ? `<span class="chip warn">needs OCR</span>` : "",
      r.ocr ? `<span class="chip ok">OCR'd</span>` : "",
    ].filter(Boolean).join("");
    const parts = (r.part_matches || []).map(p =>
      `• ${esc(p.part)}${p.used_in ? ` → ${esc(p.used_in)} (${esc(p.supplier)}, origin ${esc(p.origin)})` : ` — ${esc(p.note || "customer/EU part, not in engineering BOM")}`}`
    ).join("<br>");
    return `
    <div class="res">
      <div class="topline"><span class="name">${esc(r.name)}</span><span class="conf">${(r.size / 1024).toFixed(0)} KB · confidence ${esc(r.confidence)}</span></div>
      <div class="chips">${chips}</div>
      ${r.supplier_or_customer ? `<div class="meta">${esc(r.supplier_or_customer)}</div>` : ""}
      <div class="verdict">${esc(r.verdict)}</div>
      ${r.doc_numbers?.length ? `<div class="meta">doc numbers: ${esc(r.doc_numbers.join(", "))}</div>` : ""}
      ${parts ? `<div class="parts">${parts}</div>` : ""}
      <div class="snippet">${esc(r.snippet)}</div>
      <div class="foot">
        <label class="verify"><input type="checkbox" onchange="toggleVerify(this,'${esc(r.verify_key)}')"> mark reviewed</label>
      </div>
    </div>`;
  }).join("");
}

async function rerun() {
  $("#rerun").disabled = true;
  $("#rerun").textContent = "running…";
  const res = await api("/api/rerun", { method: "POST" });
  $("#runout").style.display = "block";
  $("#runout").textContent = res.tail || (res.ok ? "done" : "failed");
  $("#rerun").disabled = false;
  $("#rerun").textContent = "Re-run full pipeline";
  loadState();
}

/* wire-up */
const dz = $("#dropzone"), fi = $("#fileinput");
dz.addEventListener("click", () => fi.click());
dz.addEventListener("dragover", e => { e.preventDefault(); dz.classList.add("drag"); });
dz.addEventListener("dragleave", () => dz.classList.remove("drag"));
dz.addEventListener("drop", e => { e.preventDefault(); dz.classList.remove("drag"); classifyFiles(e.dataTransfer.files); });
fi.addEventListener("change", () => classifyFiles(fi.files));
$("#kind").addEventListener("change", loadCollection);
$("#filter").addEventListener("input", loadCollection);
$("#rerun").addEventListener("click", rerun);
loadState();
