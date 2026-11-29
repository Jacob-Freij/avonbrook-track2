# Devpost Draft — ONE combined post (Track 2 primary + Teammate's Track 3)

*This is the copy-paste source for the Devpost submission. Track 2 sections are final (cross-check numbers against the live demo before publishing). The **Track 3 section is a placeholder draft written from the sponsor FAQ + our crossover work — TEAMMATE: verify, edit, own your numbers.** Freeze: aim to publish by 3:00 PM.*

---

## Title
**Origin Desk — one messy data room, trade-ready product data**
*(alt if the portal wants shorter: Origin Desk — Avonbrook's data, working for you)*

## One-liner
We read all 193 files of a real small manufacturer's messy data room — English and French, scans and photos included — and turn them into evidence-linked trade documents: a CUSMA origin tracker and an EU Digital Product Passport, with a human approving every value.

## The problem
Small manufacturers leave money at the border. CUSMA lets most Canadian exports cross duty-free, but firms must certify where a product — and its inputs — came from. That means invoices, mill test reports, supplier declarations, bills of materials: two years of paper in mixed formats and languages, traps included. Many exporters skip the claim rather than fight the pile (industry estimates put rules-of-origin paperwork at **2–5% of trade value**). Meanwhile the EU's Digital Product Passport will demand the same evidence in machine-readable form.

## What we built
**A working, end-to-end pipeline on the Avonbrook data — not a mockup.**

1. **Triage & read everything.** Every one of the 193 files is profiled (type, pages, language, textless-scans). Scans and photos are read with on-device OCR (macOS Vision) — incl. a photographed mill test report that proved a "US part" was melted in Korea. French-only documents are handled and flagged, never dropped.
2. **Classify with reasons.** A deterministic, key-free classifier sorts the room into evidence collections — invoices, POs, MTRs, supplier declarations, BOMs, quality docs — plus **governance categories: PII blocked, noise parked, duplicates recognized, and the planted refusal** ("this letter does not certify the origin…") surfaced as its own category.
3. **Trace inputs.** For each AMB product line, every input is traced to supplier, country of origin and CAD value — with the source document, page and line behind every chart.
4. **Answer the real question.** "Can AMB-220 ship duty-free under CUSMA?" Verdict: **NOT YET — honestly.** 5 of 7 inputs proven; regional content computed on proven inputs only; the two missing proofs and a forced-close item become a to-do list, not a fudge.
5. **Suggest, don't decide.** HS-code conflict between the certification path (7326.90) and the customer's PO/EDI (8431.39) is surfaced for a human to resolve — chosen with name + timestamp in an approvals log.
6. **Certification outputs.** A CUSMA origin tracker and an **EU Digital Product Passport as a QR-code web page** — 14 fields, 9 currently backed by documents, 5 open fields stated plainly.
7. **Try it yourself — no laptop needed.** The whole demo runs from the hosted site: https://avonbrook-origin-desk.vercel.app. Judges can drop any file from a phone (server-rendered by a Python function); a full .zip up to ~250 MB unpacks **in the browser** and streams in 2.5 MB chunks — we upload the entire 18.9 MB Avonbrook data room live from a phone. The **full-run report** (https://avonbrook-origin-desk.vercel.app/report.html) shows all 153 extracted records with source-file provenance, the 41 OCR'd scans, and all 10 fired discrepancy checks. Hosted scans of *new* uploads are honestly flagged for OCR rather than guessed at.

## How we built it
Python core, nothing proprietary in the critical path: stdlib re/json/zipfile, pdfplumber, openpyxl, python-docx, macOS Vision OCR for photos and textless scans. Deterministic by design — a compliance trail must be re-runnable, so every value keeps file/page provenance and a confidence, and a human flips a `verified` flag. The web desk (Flask locally, a Vercel function hosted) is plain JS + CSS in a custom design system. An optional LLM tier (Spur GLM 5.3, CLI) drafts narrative summaries — it never touches provenance, and the demo runs with **zero API keys**.

## Teammate's track — Track 3, Audit-Ready, Faster
*(SECTION OWNED BY TRACK 3 MATE — edit numbers/links below)*
The same evidence base powers **ISO 9001 readiness**: the file classifier, provenance and verified-flags are shared, so one supplier certificate can be CUSMA origin proof *and* clause-8.4 evidence. Track 3's work maps Avonbrook's documents against clauses 4–10 (worked with clause numbers and titles only — no copyrighted standard text), produces a prioritized gap-to-action plan with drafted procedures, and keeps a **human quality professional** as the decision-maker with an external auditor still certifying — the hand-off the sponsor asked for.
**ADD HERE (TK3):** your headline artifact, one screenshot, your repo/demo link, your headline metric —
e.g. readiness percentage by clause, number of procedures drafted, calibrations caught.

## Challenges we ran into
Zip containers masquerading as documents (Office files are parsed, never exploded), zip-bomb and path-traversal guards (2,000-file / 600 MB caps), duplicate *vs.* "already in corpus" recognition (same MD5, same path = recognized — different path = duplicate flagged), French-only supplier docs, and the discipline to show rejected records (2 EDI records failed validation — displayed as failed) instead of quietly repairing them.

## What's next
An MCP server so a buyer's AI agent can query the passport; payload-CMS-friendly storage; the FR extraction pass we already flagged; and the standards crosswalk — one evidence base feeding CUSMA, DPP, ISO 9001 and its siblings.

## Links
- Repo: https://github.com/Jacob-Freij/avonbrook-track2
- Live desk: https://avonbrook-origin-desk.vercel.app
- Live passport: https://avonbrook-origin-desk.vercel.app/passport.html

*Built at K-Dub Hacks 2026 (Waterloo) on the Avonbrook example dataset. Avonbrook Precision Works (Example) Inc. is fictional; all values are pipeline output pending human verification.*

---

## Submission checklist (freeze: publish by ~3:00 PM)
- [ ] Teammate edits/approves the Track 3 section + adds their repo/demo link
- [ ] Screenshots: desk verdict card, category page w/ costs, HS suggestions, passport w/ QR (5 min, from the live site)
- [ ] 2-min optional demo video: phone upload → sort → category page (backup if live demo fails)
- [ ] Paste into Devpost; confirm the ONE-post-for-two-tracks setup matches what was cleared with organizers
- [ ] Verify live URL + repo public before submitting
