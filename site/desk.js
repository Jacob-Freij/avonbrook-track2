/* Origin Desk — static site renderer (vanilla JS, no build step). */
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = (n) => (n == null ? "—" : `$${Number(n).toFixed(2)}`);

const STR = {
  en: {
    brand: "Origin Desk", product: "Product", preview: "Preview product passport",
    role: "Reviewer · approvals signed with name + time",
    dz1: 'Documents read: <span class="mono" id="nfiles">193</span>',
    dz2: "Invoices, mill certificates, POs, supplier declarations, EDI, emails, photos — PDF, Excel, Word. English or French. They stay in the company's folder; we only read them.",
    dz3: "Live file ingest runs in the on-site demo — this page is the real analysis of the example data room.",
    choose: "Drop documents here",
    a1: "Answer today", a2: "North American content", est: "estimate",
    c1: "Input", c2: "Supplier", c3: "Made in", c4: "Value (CAD)",
    hs1: "we suggest, you decide", hs2: "Not a customs ruling. Your choice is saved with your name.",
    previewbtn: "Preview", f1: "Built at K-Dub Hacks 2026 · Track 2 · Manufacturing AI.",
    f2: "Example company and documents are fictional; values are pipeline output pending human verification.",
    todo: "Your to-do", inputs220: "What goes into this part", backedlbl: "Fields backed by documents",
    passportbacked: "Passport fields backed by documents", openfields: "open fields are stated honestly, with next steps",
    logs: "Approvals log", sign: "Sign & publish passport",
    qrhint: "Scan — open this desk on your phone",
    waiting: "Waiting for files — drop a folder or pick a .zip to bring this panel to life.",
  },
  fr: {
    brand: "Origin Desk", product: "Produit", preview: "Voir le passeport produit",
    role: "Vérificateur · approbations signées nom + heure",
    dz1: 'Documents lus : <span class="mono" id="nfiles">193</span>',
    dz2: "Factures, certificats de laminoir, bons de commande, déclarations de fournisseurs, EDI, courriels, photos — PDF, Excel, Word. En français ou en anglais. Ils restent dans le dossier de l'entreprise ; nous les lisons seulement.",
    dz3: "L'ingestion de fichiers se fait en démo sur place — cette page est la vraie analyse du dossier d'exemple.",
    choose: "Déposer les documents ici",
    a1: "Réponse aujourd'hui", a2: "Contenu nord-américain", est: "estimation",
    c1: "Intrant", c2: "Fournisseur", c3: "Origine", c4: "Valeur (CAD)",
    hs1: "nous suggérons, vous décidez", hs2: "Ce n'est pas une décision douanière. Votre choix est enregistré avec votre nom.",
    previewbtn: "Voir", f1: "Construit à K-Dub Hacks 2026 · Volet 2 · IA manufacturière.",
    f2: "L'entreprise et les documents d'exemple sont fictifs ; les valeurs proviennent du pipeline, en attente de vérification humaine.",
    todo: "À faire", inputs220: "Ce qui entre dans cette pièce", backedlbl: "Champs appuyés par des documents",
    passportbacked: "Champs du passeport appuyés par des documents", openfields: "les champs ouverts sont indiqués honnêtement, avec les prochaines étapes",
    logs: "Registre des approbations", sign: "Signer et publier le passeport",
    qrhint: "Scannez — ouvrez ce bureau sur votre téléphone",
    waiting: "En attente de fichiers — déposez un dossier ou un .zip pour activer cette section.",
  },
};
let lang = "en";

let DESK = null;
let PARTS = null;
let current = "AMB-220";
const CORPUS_FILL_THRESHOLD = 100;   // recognized files needed before the review panels fill in

const isEmpty = () => { try { return localStorage.getItem("od-empty") === "1"; } catch (e) { return false; } };
const setEmpty = (v) => { try { v ? localStorage.setItem("od-empty", "1") : localStorage.removeItem("od-empty"); } catch (e) { } };
const emptyRow = (extra) => `<div class="todo-row"><span class="tt"><b>Waiting for files…</b><span>${esc(STR[lang].waiting)}${extra ? " " + esc(extra) : ""}</span></span></div>`;

async function boot() {
  DESK = await fetch("./data/desk.json").then(r => r.json());
  PARTS = DESK.parts;
  $("#partsel").innerHTML = Object.keys(PARTS)
    .map(p => `<option value="${p}">${esc(p)} · ${esc(PARTS[p].name.split(",")[0])}</option>`).join("");
  $("#partsel").addEventListener("change", e => render(e.target.value));
  $("#btn-en").addEventListener("click", () => setLang("en"));
  $("#btn-fr").addEventListener("click", () => setLang("fr"));
  $("#choose").addEventListener("click", () => $("#filesinput").click());
  $("#clearbtn").addEventListener("click", clearDemo);
  $("#filesinput").addEventListener("change", e => ingestFiles(Array.from(e.target.files || [])));
  const dz = $("#dz");
  dz.addEventListener("dragover", e => { e.preventDefault(); dz.style.borderColor = "#F0A63A"; });
  dz.addEventListener("dragleave", () => dz.style.borderColor = "");
  dz.addEventListener("drop", e => {
    e.preventDefault(); dz.style.borderColor = "";
    ingestFiles(Array.from(e.dataTransfer.files || []));
  });
  $("#hs-confirm").addEventListener("click", () => hsDecision(true));
  $("#hs-other").addEventListener("click", () => hsDecision(false));
  $("#signbtn").addEventListener("click", signPassport);
  window.addEventListener("hashchange", route);
  setLang(lang);
  render("AMB-220");
  try {
    if (window.QRCode && document.getElementById("sbqr")) {
      const q = new QRCode(document.getElementById("sbqr"), { width: 92, height: 92 });
      q.makeCode(location.origin + "/");
    }
  } catch (e) { }
  loadIngestLS();
  route();
  wireLocalBridge();
}

/* If we're running beside the full local backend, say so (bigger tools live there). */
async function wireLocalBridge() {
  try {
    const r = await fetch("/api/state");
    const s = await r.json();
    if (!s.hosted) {
      $("#dzstat").innerHTML = "Running beside the full desk — folder drops, OCR and certification builds live at <a href='/'>the local desk</a>.";
    }
  } catch (e) { /* static-only host */ }
}

/* --------------------------------------------------- live ingest (hosted safe) */
const INGEST_GROUPS = [
  ["CUSMA evidence", c => /certification of origin|REFUSAL|trade compliance|invoice|purchase order/.test(c)],
  ["Origin proof (mill certs)", c => /MTR/.test(c)],
  ["Supplier certificates", c => /supplier certificate/.test(c)],
  ["EU Product Passport", c => /DPP/.test(c)],
  ["ISO 9001 (Track 3)", c => /Track 3|quality/.test(c)],
  ["BOM / engineering", c => /BOM/.test(c)],
  ["Scans — need OCR", c => /image|scan/.test(c)],
  ["Noise — parked", c => /noise/.test(c)],
  ["PII — blocked", c => /PII/.test(c)],
  ["Duplicates", (c, r) => r.duplicate_of],
];
let ingestItems = [];
let ingestShowAll = false;

/* rough manual-handling estimate, per document in this category: minutes of
   trained-clerk time [lo,hi]. Transparent heuristic, shown as such. */
const COST_PER_DOC = {
  "CUSMA evidence": [25, 55], "Origin proof (mill certs)": [20, 50],
  "Supplier certificates": [20, 45], "EU Product Passport": [40, 75],
  "ISO 9001 (Track 3)": [30, 60], "BOM / engineering": [15, 35],
  "Scans — need OCR": [45, 90], "Noise — parked": [5, 10],
  "PII — blocked": [60, 120], "Context / other": [10, 20],
  "Duplicates": [5, 10],
};
const CLERK_RATE = 48; // CAD/hour, rough
const costRange = ([lo, hi]) => `$${Math.round(lo / 60 * CLERK_RATE)}–${Math.round(hi / 60 * CLERK_RATE)}`;

function groupOf(r) {
  const c = r.category || "";
  for (const [g, test] of INGEST_GROUPS) {
    try { if (test(c, r)) return g; } catch (e) { }
  }
  return "Context / other";
}

function saveIngestLS() {
  try { localStorage.setItem("od-ingest", JSON.stringify({ at: Date.now(), items: ingestItems.slice(0, 150) })); } catch (e) { }
}
function loadIngestLS() {
  try {
    const s = JSON.parse(localStorage.getItem("od-ingest") || "null");
    if (!ingestItems.length && s && s.items && Date.now() - s.at < 6 * 36e5) {
      ingestItems = s.items;
      $("#ingest").style.display = "";
      $("#dzstat").textContent = "showing your last upload (kept in this browser only)";
      renderIngest();
      renderBuildSummary();
      corpusFillCheck();
    }
  } catch (e) { }
}

function chunkByBytes(files, cap = 2500000) {
  const chunks = [[]]; let size = 0;
  for (const f of files) {
    if (size + (f.size || 0) > cap && chunks[chunks.length - 1].length) {
      chunks.push([]); size = 0;
    }
    chunks[chunks.length - 1].push(f);
    size += (f.size || 0);
  }
  return chunks.filter(c => c.length);
}

async function ingestFiles(files) {
  files = files.filter(f => f && (f.size || 0) < 260 * 1024 * 1024);
  if (!files.length) return;
  $("#ingest").style.display = "";
  $("#dzstat").textContent = "reading…";
  ingestItems = [];
  // browser-side unzip so any phone can feed the desk a whole folder (.zip up to ~250MB)
  files = await expandZips(files, n => { $("#dzstat").textContent = `unpacking zip… ${n}`; });
  files = files.filter(f => f && (f.size || 0) < 40 * 1024 * 1024);
  const chunks = chunkByBytes(files);
  let done = 0;
  for (const chunk of chunks) {
    $("#dzstat").textContent = `reading ${done} / ${files.length} — results below`;
    const fd = new FormData();
    for (const f of chunk) fd.append("files", f, f.name);
    try {
      const res = await fetch("/api/classify", { method: "POST", body: fd }).then(r => r.json());
      ingestItems.push(...(Array.isArray(res) ? res : [{ name: "?", error: "bad response" }]));
    } catch (e) {
      ingestItems.push(...chunk.map(f => ({ name: f.name, error: String(e) })));
    }
    done += chunk.length;
    $("#dzstat").textContent = `read ${done} / ${files.length} — results below`;
    renderIngest();
    saveIngestLS();
  }
  ingestShowAll = false;
  corpusFillCheck();
  renderBuildSummary();
}

/* the review panels (to-dos, inputs, HS) wait for files after a Clear; they
   fill back in the moment the recognized corpus says the full data room is present */
function corpusFillCheck() {
  if (!isEmpty()) { render(current); return; }
  const known = ingestItems.filter(r => r.recognized_in_corpus).length;
  if (known >= CORPUS_FILL_THRESHOLD) {
    setEmpty(false);
    $("#dzstat").textContent = `full corpus recognized (${known} files) — filling in the review panels`;
    render(current);
  } else if (ingestItems.length) {
    $("#dzstat").textContent = `read ${ingestItems.length} — waiting on the full corpus before the review panels fill in (${known} recognized)`;
  }
}

/* JSZip: expand archives in the browser (Office files are never archives — server parses those;
   here we only unpack true .zip uploads, keeping folder paths in the file name). */
const OFFICE = /\.(xlsx|xlsm|docx|pptx|odt|ods|odp)$/i;
async function expandZips(files, onTick) {
  if (typeof JSZip === "undefined") return files;
  const out = [];
  for (const f of files) {
    if (!/\.zip$/i.test(f.name) || OFFICE.test(f.name)) { out.push(f); continue; }
    let zip;
    try { zip = await JSZip.loadAsync(f); } catch (e) {
      out.push(f);  // let the server take a shot at it
      continue;
    }
    let n = 0;
    const inner = [];
    const names = Object.keys(zip.files);
    for (const name of names) {
      const ent = zip.files[name];
      if (ent.dir || name.startsWith("__MACOSX") || /(^|\/)\.DS_Store$/.test(name)) continue;
      if (inner.length >= 2000) break;
      const blob = await ent.async("blob");
      if (blob.size > 3.5 * 1024 * 1024) {
        ingestItems.push({ name: name, error: "skipped in this hosted pass: single file over the 4.5 MB serverless request cap" });
        continue;
      }
      inner.push(new File([blob], name, { type: blob.type }));
      onTick(++n);
    }
    out.push(...inner);
  }
  return out;
}

/* client-side "build" moment: the shape of a certification pass over whatever was uploaded */
function renderBuildSummary() {
  const n = ingestItems.length;
  if (!n) { $("#buildsum").style.display = "none"; return; }
  const items = ingestItems.filter(r => !r.error || r.category);
  const cats = {};
  items.forEach(r => { const g = groupOf(r); cats[g] = (cats[g] || 0) + 1; });
  const cnt = f => items.filter(f).length;
  const refusal = cnt(r => /REFUSAL/.test(r.category || ""));
  const pii = cnt(r => /PII/.test(r.category || ""));
  const noise = cnt(r => /noise/.test(r.category || ""));
  const dups = cnt(r => r.duplicate_of);
  const known = cnt(r => r.recognized_in_corpus);
  const scans = cnt(r => r.needs_ocr);
  const parts = new Set();
  items.forEach(r => (r.part_matches || []).forEach(p => parts.add(p.used_in || p.part)));
  const suppliers = new Set();
  items.forEach(r => r.supplier_or_customer && suppliers.add(r.supplier_or_customer));
  const mins = items.reduce((a, r) => a + np((COST_PER_DOC[groupOf(r)] || [10, 20])[0]), 0);
  const minsHi = items.reduce((a, r) => a + np((COST_PER_DOC[groupOf(r)] || [10, 20])[1]), 0);
  function np(x) { return x; }
  const dur = s => s > 90 ? `${(s / 60).toFixed(1)} h` : `${s} min`;

  $("#buildtitle").textContent = `Instant build — ${n} file${n - 1 ? "s" : ""} organized`;
  $("#buildbody").innerHTML = `
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin:8px 0 2px">
      ${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([g, c]) =>
        `<a class="tagline medium" href="#/category/${encodeURIComponent(g)}" style="text-decoration:none">${esc(g)} · ${c}</a>`).join("")}
    </div>
    <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:10px">
      ${refusal ? `<span class="note">⚠️ <b>${refusal}</b> origin refusal${refusal - 1 ? "s" : ""} caught</span>` : ""}
      ${pii ? `<span class="note">🔐 <b>${pii}</b> PII file${pii - 1 ? "s" : ""} blocked from the corpus</span>` : ""}
      ${noise ? `<span class="note">🗄️ <b>${noise}</b> parked as noise</span>` : ""}
      ${dups ? `<span class="note">🧾 <b>${dups}</b> duplicate${dups - 1 ? "s" : ""} flagged</span>` : ""}
      ${known ? `<span class="note">✅ <b>${known}</b> recognized from the live corpus</span>` : ""}
      ${scans ? `<span class="note">📷 <b>${scans}</b> scan${scans - 1 ? "s" : ""} flagged for OCR (honest — no OCR on this hosted pass)</span>` : ""}
      ${parts.size ? `<span class="note">🔩 parts touched: <span class="mono">${esc([...parts].slice(0, 6).join(", "))}${parts.size > 6 ? "…" : ""}</span></span>` : ""}
      ${suppliers.size ? `<span class="note">🤝 parties: ${esc([...suppliers].slice(0, 3).join(" · "))}${suppliers.size > 3 ? "…" : ""}</span>` : ""}
    </div>`;
  $("#buildnote").innerHTML = `By hand this sorting pass is roughly <b class="mono">${dur(mins)}–${dur(minsHi)}</b> of trained review (<span class="mono">≈ CAD ${Math.round(mins / 60 * CLERK_RATE)}–${Math.round(minsHi / 60 * CLERK_RATE)}</span> at ~$${CLERK_RATE}/h) — the desk just did it while you watched. Scans and photos on a phone demo are flagged for OCR rather than guessed at; the certified tracker and passport build from the full machine pipeline — <a href="/report.html" style="color:var(--brand)">see the full-run report</a> for the complete example run (193 files → 153 records + 2 honestly rejected, all 10 checks fired).`;
  $("#buildsum").style.display = "";
}

function renderIngest() {
  $("#ingesttitle").textContent = `What the readers saw · ${ingestItems.length} file${ingestItems.length - 1 ? "s" : ""}`;
  const counts = {};
  ingestItems.forEach(r => { const g = groupOf(r); counts[g] = (counts[g] || 0) + 1; });
  $("#ingest-chips").innerHTML =
    `<span class="note" style="margin-right:6px">Sorted into:</span>` +
    Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([g, n]) =>
      `<a class="tagline ${/Noise|Context/.test(g) ? "medium" : /PII|Scans/.test(g) ? "high" : "medium"}" href="#/category/${encodeURIComponent(g)}" style="font-size:12px;cursor:pointer;text-decoration:none">${esc(g)} · ${n}</a>`).join("");

  const shown = ingestShowAll ? ingestItems : ingestItems.slice(0, 5);
  const row = (r) => {
    if (r.error && !r.category) {
      return `<div class="todo-row"><span class="tt"><b class="mono">${esc(r.name)}</b><span>${esc(r.error)}</span></span></div>`;
    }
    const flags = [
      r.duplicate_of ? `duplicate of ${esc(r.duplicate_of[0])}` : "",
      r.recognized_in_corpus ? "recognized — already in corpus" : "",
      r.needs_ocr ? "scan — needs OCR" : "",
    ].filter(Boolean).join(" · ");
    const parts = (r.part_matches || []).map(p =>
      `${esc(p.part)}${p.used_in ? ` → ${esc(p.used_in)} (${esc(p.supplier || "")})` : ` — ${esc(p.note || "")}`}`).join(" · ");
    return `
    <div class="todo-row">
      <span class="tt">
        <b class="mono">${esc(r.name)}</b>
        <span>${esc(r.verdict)}</span>
        ${parts ? `<span class="note mono">parts: ${parts}</span>` : ""}
        ${r.doc_numbers?.length ? `<span class="note mono">docs: ${esc(r.doc_numbers.join(", "))}</span>` : ""}
      </span>
      <a class="tagline ${/PII/.test(r.category) ? "high" : /noise/.test(r.category) ? "high" : /MTR|certificate|origin|DPP/.test(r.category) ? "medium" : ""}" href="#/category/${encodeURIComponent(groupOf(r))}" style="text-decoration:none">${esc(r.category)}</a>
      <span class="note">${flags}</span>
    </div>`;
  };
  const rows = shown.map(row).join("");
  const more = !ingestShowAll && ingestItems.length > 5
    ? `<div class="todo-row" style="border:0"><button class="tcomplete" id="showall">Show all ${ingestItems.length} files →</button></div>` : "";
  $("#ingest-rows").innerHTML = rows + more;
  const btn = $("#showall");
  if (btn) btn.addEventListener("click", () => { ingestShowAll = true; renderIngest(); });
}

/* Full local reset for the demo device: wipes this browser's upload results,
   the cached last batch, and your HS/sign choices (the shipped run's own
   approvals from data/verified.json stay — those are pipeline output). */
function clearDemo() {
  ingestItems = [];
  ingestShowAll = false;
  ["od-ingest", "od-hs", "od-signed"].forEach(k => {
    try { localStorage.removeItem(k); } catch (e) { }
  });
  setEmpty(true);
  $("#ingest").style.display = "none";
  $("#buildsum").style.display = "none";
  $("#ingest-rows").innerHTML = "";
  $("#ingest-chips").innerHTML = "";
  $("#dzstat").textContent = "cleared — fresh start";
  const fi = $("#filesinput");
  if (fi) fi.value = "";   // allow re-picking the same file
  render(current);
  if (location.hash.startsWith("#/category")) location.hash = "#/";
  else route();
}

/* ================= hash router: overview / check inputs / HS+sign / category ================= */
function route() {
  const h = (location.hash || "").replace(/^#\/?/, "");   // "#/hs"→"hs", "#/category/x"→"category/x", "#/"→""
  const [view, arg] = h.split("/");
  ["view-over", "view-check", "view-hs", "view-cat"].forEach(id => { document.getElementById(id).style.display = "none"; });
  if (view === "category") { renderCategory(decodeURIComponent(arg || "")); document.getElementById("view-cat").style.display = ""; }
  else if (view === "check") { renderCheck(); document.getElementById("view-check").style.display = ""; }
  else if (view === "hs") { renderHs(); document.getElementById("view-hs").style.display = ""; }
  else { document.getElementById("view-over").style.display = ""; }
  window.scrollTo(0, 0);
}

function renderCategory(g) {
  const items = ingestItems.filter(r => groupOf(r) === g);
  $("#cat-title").textContent = g;
  $("#cat-count").textContent = `Files in this category · ${items.length}`;
  const mins = COST_PER_DOC[g] || [10, 20];
  const totLo = mins[0] * items.length, totHi = mins[1] * items.length;
  $("#cat-head").textContent = `${items.length} file${items.length - 1 ? "s" : ""} sorted here out of ${ingestItems.length} uploaded. Click any category bubble on the desk to switch.`;
  $("#cat-cost").innerHTML = items.length
    ? `Rough estimate if a person handled these by hand: <b class="mono">≈ ${(totLo / 60).toFixed(1)}–${(totHi / 60).toFixed(1)} h</b> of trained review ≈ <b class="mono">CAD ${Math.round(totLo / 60 * CLERK_RATE)}–${Math.round(totHi / 60 * CLERK_RATE)}</b> at ~$${CLERK_RATE}/h — the desk does this pass in seconds. Estimate only, shown per file below.`
    : `No files here yet — upload some on the desk (back link above), or try the demo batch at the table.`;
  $("#cat-rows").innerHTML = items.map(r => {
    if (r.error && !r.category) {
      return `<div class="todo-row"><span class="tt"><b class="mono">${esc(r.name)}</b><span>${esc(r.error)}</span></span></div>`;
    }
    const flags = [
      r.duplicate_of ? `duplicate of ${esc(r.duplicate_of[0])}` : "",
      r.recognized_in_corpus ? "recognized — already in corpus" : "",
      r.needs_ocr ? "scan — needs OCR on the demo-table machine" : "",
    ].filter(Boolean).join(" · ");
    const parts = (r.part_matches || []).map(p =>
      `${esc(p.part)}${p.used_in ? ` → ${esc(p.used_in)} (${esc(p.supplier || "")})` : ` — ${esc(p.note || "")}`}`).join(" · ");
    return `
    <div class="todo-row">
      <span class="tt">
        <b class="mono">${esc(r.name)}</b>
        <span><b>Why this category:</b> ${esc(r.verdict)}</span>
        ${r.snippet ? `<span class="note mono">read: “${esc(r.snippet.slice(0, 120))}…”</span>` : ""}
        ${parts ? `<span class="note mono">parts: ${parts}</span>` : ""}
        ${r.doc_numbers?.length ? `<span class="note mono">docs: ${esc(r.doc_numbers.join(", "))}</span>` : ""}
        ${r.supplier_or_customer ? `<span class="note">party: ${esc(r.supplier_or_customer)}</span>` : ""}
        ${flags ? `<span class="note">${flags}</span>` : ""}
      </span>
      <span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px">
        <span class="tagline ${/PII/.test(r.category) ? "high" : /noise/.test(r.category) ? "high" : "medium"}">${esc(r.category)}</span>
        <span class="note mono">≈ ${costRange(mins)} by hand</span>
      </span>
    </div>`;
  }).join("");
}

function renderCheck() {
  const p = PARTS[current];
  if (isEmpty()) {
    $("#checktitle").textContent = "Check inputs · waiting for files";
    $("#checkbody").innerHTML = emptyRow() + `<div class="todo-row"><span class="tt"><b>Nothing to check yet.</b><span>Drop the data room on the desk (or a .zip from your phone) — the corpus fills this page with what's proven and what needs proof.</span></span></div>`;
    return;
  }
  const need = p.proven.y - p.proven.x;
  $("#checktitle").textContent = `Check inputs · ${need} ${p.is_dpp ? "open fields" : "need proof"}`;
  const todos = p.todos.map((t, i) => `
    <div class="todo-row ${i === 0 ? "hot" : ""}">
      <span class="tt"><b>${esc(t.title)}</b><span>${esc(t.sub)}</span></span>
      <span class="tagline ${esc(t.tag)}">${t.tag === "high" ? "important" : "check"}</span>
      <button class="tcomplete" onclick="location.hash='${/HS|code/i.test(t.title) ? "#/hs" : "#/"}'">Review</button>
    </div>`).join("");
  const unproven = p.inputs.filter(i => i.proof !== "Proven");
  const rowsU = unproven.map(i => `
    <div class="todo-row">
      <span class="tt"><b>${esc(i.description)}</b><span>${esc(i.supplier)} · made in ${esc(i.made_in)} · ${esc(money(i.ext_cost_cad))}</span>
      <span class="note mono">evidence so far: ${esc((i.evidence || []).join(" · ") || "—")}</span></span>
      <span class="tagline high">${esc(i.proof)}</span>
    </div>`).join("");
  $("#checkbody").innerHTML = `
    <div class="todo-row"><span class="tt"><b>Your to-do list for ${esc(current)}</b><span>Moved here from the desk so the review has one home.</span></span></div>
    ${todos || `<div class="todo-row"><span class="tt"><b>Nothing standing in the way.</b><span>Confirm the HS code and sign.</span></span></div>`}
    ${unproven.length ? `
    <div class="todo-row" style="background:var(--bg-raised)"><span class="tt"><b>Inputs not yet proven (${unproven.length})</b>
      <span>These lack document-backed origin evidence — the honest gap list for ${esc(current)}.</span></span></div>${rowsU}` : ""}`;
}

function renderHs() {
  const p = PARTS[current];
  if (isEmpty()) {
    $("#hsdocs2").textContent = "0 documents checked";
    $("#hslist").innerHTML = `<div class="opt" style="border:1px dashed var(--line-strong);cursor:default"><span class="top"><span class="code">—</span></span>
      <span class="desc"><b>Waiting for files…</b> suggestions appear once the corpus is read.</span></div>`;
    $("#signstate").textContent = "Waiting for files — confirm an HS code after the corpus is in.";
    return;
  }
  const storedHs = JSON.parse(localStorage.getItem("od-hs") || "null") || {};
  $("#hsdocs2").textContent = `${p.hs.docs_checked} documents checked`;
  $("#hslist").innerHTML = p.hs.options.map(o => `
    <div class="opt ${o.suggested ? "sug" : ""}" style="cursor:default">
      <span class="top"><span class="code">${esc(o.code)}</span>${o.suggested ? `<span class="badge-sug">SUGGESTED</span>` : ""}</span>
      <span class="desc">${esc(o.desc)}</span>
      <span class="src">Used in: ${esc(o.used_in)}</span>
      <button class="tcomplete" data-code="${esc(o.code)}">${storedHs[current]?.code === o.code ? "✓ confirmed" : "Confirm"}</button>
    </div>`).join("");
  $("#hslist").querySelectorAll("button[data-code]").forEach(b =>
    b.addEventListener("click", () => { setHsChoice(b.dataset.code, true); renderHs(); }));
  updateSignState();
}

function updateSignState() {
  const hs = (JSON.parse(localStorage.getItem("od-hs") || "null") || {})[current];
  const signed = (JSON.parse(localStorage.getItem("od-signed") || "null") || {})[current];
  $("#signbtn").disabled = false;
  $("#signstate").textContent = signed
    ? `Signed by Demo User · ${signed.at} — draft downloaded. (Demo flow: simulates a passed review; the evidence-linked certified pages build at the demo table.)`
    : hs
      ? `HS ${hs.code} confirmed for ${current}. Review passed (demo) — signing downloads a passport draft file.`
      : `Confirm one of the suggested codes first, then sign (demo flow).`;
}

function signPassport() {
  const hs = (JSON.parse(localStorage.getItem("od-hs") || "null") || {})[current];
  if (!hs) { $("#signstate").textContent = "Confirm an HS code first — then this unlocks."; return; }
  const at = new Date().toLocaleString();
  try {
    const signed = JSON.parse(localStorage.getItem("od-signed") || "null") || {};
    signed[current] = { at, hs: hs.code };
    localStorage.setItem("od-signed", JSON.stringify(signed));
  } catch (e) { }
  const blob = new Blob([passportHtml(current)], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${current}-passport-draft.html`;
  document.body.appendChild(a); a.click(); a.remove();
  updateSignState();
  renderApprovals();
}

function passportHtml(part) {
  const p = PARTS[part];
  const hs = (JSON.parse(localStorage.getItem("od-hs") || "null") || {})[part];
  const rows = p.inputs.map(i => `<tr><td>${esc(i.description)}</td><td>${esc(i.supplier)}</td><td>${esc(i.made_in)}</td><td>${esc(money(i.ext_cost_cad))}</td><td>${esc(i.proof)}</td></tr>`).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(part)} — passport draft</title>
<style>body{font:14px/1.55 -apple-system,'Segoe UI',sans-serif;color:#221E33;max-width:840px;margin:32px auto;padding:0 20px}
h1{border-left:4px solid #F0A63A;padding-left:12px;font-size:24px}
.sig{background:#EAF5EA;border:1px solid #B9DCBB;padding:10px 14px;border-radius:4px;margin:18px 0}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #DEDBE7;padding:6px 10px;text-align:left;font-size:12.5px}
th{background:#F6F5F9;text-transform:uppercase;font-size:11px;letter-spacing:.06em}.note{color:#6F6A86;font-size:12px}</style></head><body>
<h1>${esc(part)} — product passport draft</h1>
<p class="note">${esc(p.name)} · generated by Origin Desk (K-Dub Hacks demo). Values are pipeline output pending human verification — not a real certification.</p>
<div class="sig"><b>Signed:</b> Demo User · ${esc(new Date().toLocaleString())}${hs ? ` · HS ${esc(hs.code)} (reviewer choice)` : ""} — demo signature only.</div>
<p><b>Status:</b> ${p.is_dpp ? `${p.proven.x}/${p.proven.y} passport fields backed by documents` : `${p.proven.x}/${p.proven.y} inputs proven · regional content ${p.regional_pct}% on proven inputs`}</p>
<table><tr><th>Input</th><th>Supplier</th><th>Made in</th><th>Value (CAD)</th><th>Proof</th></tr>${rows}</table>
<p class="note">${p.todos.length ? `Open items: ${p.todos.map(t => esc(t.title)).join("; ")}.` : "No open to-dos at signing time."} Evidence links and the full CUSMA tracker live in the submitted repo.</p>
</body></html>`;
}

function setLang(l) {
  lang = l;
  $("#btn-en").setAttribute("aria-pressed", l === "en");
  $("#btn-fr").setAttribute("aria-pressed", l === "fr");
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const k = el.dataset.i18n;
    if (STR[l][k] != null) el.innerHTML = STR[l][k];
  });
  if (PARTS) render(current);
}

function hsDecision(useSuggested) {
  const d = PARTS[current].hs.options;
  const chosen = useSuggested ? d.find(o => o.suggested) : d.find(o => !o.suggested);
  if (chosen) setHsChoice(chosen.code);
}

function setHsChoice(code) {
  const stored = JSON.parse(localStorage.getItem("od-hs") || "{}");
  stored[current] = { code, at: new Date().toLocaleString() };
  localStorage.setItem("od-hs", JSON.stringify(stored));
  render(current);
  const sh = (JSON.parse(localStorage.getItem("od-signed") || "null") || {})[current];
  if (!sh) { updateSignState(); }
}

function steps(part) {
  if (isEmpty()) {
    return [
      { t: `Documents read · 0`, state: "todo" },
      { t: `Check inputs`, sub: `waiting for files`, state: "todo" },
      { t: "Confirm HS code", sub: `waiting for files`, state: "todo" },
      { t: STR[lang].sign, state: "todo" },
    ];
  }
  const need = part.proven.y - part.proven.x;
  return [
    { t: `Documents read · ${DESK.files_read}`, state: "done" },
    { t: `Check inputs`, sub: `${part.is_dpp ? `${need} open fields` : `${need} need proof`}`, state: "now" },
    { t: "Confirm HS code", sub: `${part.hs.options.length} suggestion${part.hs.options.length > 1 ? "s" : ""}`, state: "todo" },
    { t: STR[lang].sign, state: "todo" },
  ];
}

function render(part) {
  current = part;
  const p = PARTS[part];
  document.title = `Origin Desk — ${part} · Not ready`;

  $("#qtitle").textContent = p.is_dpp
    ? "Is the Digital Product Passport ready to send?"
    : `Can ${part} ship duty-free under CUSMA?`;

  // stepper (steps 2–4 navigate to their pages)
  $("#steps").innerHTML = steps(p).map((s, i) => {
    const dot = s.state === "done"
      ? `<span class="dot done"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3"><path d="M5 12l5 5 9-10"/></svg></span>`
      : `<span class="dot ${s.state === "now" ? "now" : "todo"}">${i + 1}</span>`;
    const cls = s.state === "done" ? "ok" : (s.state === "now" ? "" : "off");
    const link = `<li aria-hidden="true" class="link ${s.state === "done" ? "done" : ""}"></li>`;
    const href = i === 1 ? "#/check" : (i >= 2 ? "#/hs" : "#/");
    const body = `<span style="display:flex;gap:14px;align-items:center">${dot}<span style="display:flex;flex-direction:column"><span class="t1 ${cls}">${esc(s.t)}</span>${s.sub ? `<span class="t2">${esc(s.sub)}</span>` : ""}</span></span>`;
    return (i ? link : "") + `<li>${i === 0 ? body : `<a href="${href}" style="color:inherit;text-decoration:none">${body}</a>`}</li>`;
  }).join("");

  // answer cards
  const empty = isEmpty();
  $("#verdictnote").textContent = empty
    ? STR[lang].waiting
    : p.is_dpp
      ? `${p.proven.y - p.proven.x} open fields - the buyer's questions are in your to-do.`
      : `Fix the ${p.todos.length} items below and this can be certified.`;
  if (p.is_dpp) {
    $("#card-regional").style.display = "none";
    $("#backed-label").textContent = STR[lang].passportbacked;
    $("#backed").innerHTML = empty ? `<span class="mono">—</span>` : `${p.proven.x}<small> / ${p.proven.y}</small>`;
    $("#backednote").textContent = STR[lang].openfields;
  } else {
    $("#card-regional").style.display = "";
    $("#backed-label").textContent = STR[lang].backedlbl;
    $("#regional").textContent = empty ? "—" : `${p.regional_pct}%`;
    $("#bar").innerHTML = empty
      ? `<span style="flex:1;background:var(--line)"></span>`
      : `<span style="width:${p.regional_pct}%;background:#322A55"></span><span style="flex:1;background:#F0A63A"></span>`;
    $("#backed").innerHTML = empty
      ? `<span class="mono">—</span>`
      : `${p.proven.x}<small> inputs proven / ${p.proven.y}</small>`;
  }

  // to-do
  $("#todotitle").textContent = `${STR[lang].todo} · ${empty ? 0 : p.todos.length}`;
  $("#todos").innerHTML = empty
    ? emptyRow("(The to-do list is produced from the dropped folder.)")
    : (p.todos.map((t, i) => `
    <div class="todo-row ${i === 0 ? "hot" : ""}">
      <span class="tt"><b>${esc(t.title)}</b><span>${esc(t.sub)}</span></span>
      <span class="tagline ${esc(t.tag)}">${t.tag === "high" ? "important" : "check"}</span>
      <button class="tcomplete" onclick="goto('${/HS|code/i.test(t.title) ? "hs" : "inputs-sec"}')">Review</button>
    </div>`).join("") || `<div class="todo-row"><span class="tt"><b>Nothing standing in the way.</b><span>Confirm the HS code and publish.</span></span></div>`);

  // inputs table
  $("#inputstitle").textContent = `${STR[lang].inputs220} · ${empty ? 0 : p.inputs.length} inputs`;
  $("#inputs").innerHTML = empty
    ? `<tr><td colspan="5" class="note" style="padding:16px 20px"><b>Waiting for files…</b> — supply provenance, values and origins appear once the corpus is read.</td></tr>`
    : p.inputs.map(i => `
    <tr class="${i.proof === "Proven" ? "" : "warn"}">
      <td>${esc(i.description)}<span class="evdoc mono">${esc(i.input)}</span></td>
      <td>${esc(i.supplier)}</td>
      <td>${esc(i.made_in)}</td>
      <td class="mono" style="text-align:right;padding-right:20px">${esc(money(i.ext_cost_cad))}</td>
      <td style="padding-right:20px"><span class="pv ${i.tone}">${esc(i.proof)}
        <span class="evdoc">${esc((i.evidence || []).join(" · ").split("/").pop().split("#")[0])}</span></td>
    </tr>`).join("");

  // HS card
  $("#hsdocs").textContent = empty ? "0 documents checked" : `${p.hs.docs_checked} documents checked`;
  $("#hsopts").innerHTML = empty
    ? `<div class="opt" style="border:1px dashed var(--line-strong);cursor:default"><span class="top"><span class="code">—</span></span>
       <span class="desc"><b>Waiting for files…</b> HS suggestions appear once the corpus is read and cross-checked.</span>
       <span class="src">Confirm/Use buttons unlock after the corpus is in.</span></div>`
    : p.hs.options.map(o => `
    <div class="opt ${o.suggested ? "sug" : ""}">
      <span class="top"><span class="code">${esc(o.code)}</span>${o.suggested ? `<span class="badge-sug">SUGGESTED</span>` : ""}</span>
      <span class="desc">${esc(o.desc)}</span>
      <span class="src">Used in: ${esc(o.used_in)}</span>
    </div>`).join("");
  const sug = p.hs.options.find(o => o.suggested), other = p.hs.options.find(o => !o.suggested);
  $("#hs-confirm").style.display = empty ? "none" : "";
  $("#hs-other").style.display = (!empty && other) ? "" : "none";
  if (!empty) $("#hs-confirm").textContent = `Confirm ${sug ? sug.code : "…"}`;
  if (!empty && other) $("#hs-other").textContent = `Use ${other.code}`;
  const storedHs = JSON.parse(localStorage.getItem("od-hs") || "{}")[current];
  $("#hs-done").style.display = storedHs ? "inline" : "none";
  if (storedHs) {
    $("#hs-done").textContent = `Confirmed ${storedHs.code} for ${current} — Demo User · ${storedHs.at}`;
    const sel = $("[data-i18n='hs1']");
  }
  renderApprovals();
}

function renderApprovals() {
  const hs = JSON.parse(localStorage.getItem("od-hs") || "{}");
  const signed = JSON.parse(localStorage.getItem("od-signed") || "null") || {};
  const rows = [];
  for (const [part, h] of Object.entries(hs)) {
    rows.push({ what: `Confirmed HS ${h.code} · ${part}`, by: "Demo User", at: h.at });
  }
  for (const [part, s] of Object.entries(signed)) {
    rows.push({ what: `Signed passport draft · ${part} (HS ${s.hs})`, by: "Demo User", at: s.at });
  }
  for (const a of DESK.approvals || []) {
    rows.push({ what: `${a.what.split("|")[0]} verified · ${String(a.what.split("|")[1] || "").split("/").pop().split("#")[0]}`, by: a.by, at: (a.at || "").replace("T", " ").slice(0, 16) });
  }
  $("#approvals-sec").style.display = rows.length ? "" : "none";
  $("#approvals").innerHTML = rows.slice(0, 8).map(r => `
    <div class="alrow"><span>${esc(r.what)}</span><span class="who">${esc(r.by)} · ${esc(r.at)}</span></div>`).join("");
}

function goto(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

boot();
