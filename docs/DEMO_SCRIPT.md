# Demo Script — Pitch (10–15 min, combined slot, Track 2 leads, **zero laptop needed**)

*Print or keep on phone. Freeze 3:00 PM. Everything below runs on the hosted site — the laptop is only a backup, not a dependency. `TK3` = teammate's beat (they own the words).*

## 0 · Pre-flight (5 min before you present)
- [ ] Phone: **https://avonbrook-origin-desk.vercel.app** open, hard-refreshed, and **`99_Misc.zip` in the Files app** (18.9 MB — it's the finale)
- [ ] Before every new run: hit **“Clear & start fresh”** (next to Choose files) so no previous judge's session bleeds in
- [ ] One tab on the hosted full-run report: `https://avonbrook-origin-desk.vercel.app/report.html`
- [ ] One tab on the AMB-230 passport: `/passport.html` (the QR encodes the live URL)
- [ ] Demo file pair ready to hand judges: `Bayline_Supplier_Declaration_May2026.pdf` + any photo
- [ ] (Optional backup) laptop with `http://localhost:8877/` running — never required
- If the venue wifi dies: the phone's own hotspot can carry the projector; worst case, this script + the report page carry the story with zero interactivity.

## 1 · Hook (30s)
> "Last year, only about **38% of US imports from Canada** came in under CUSMA — even though roughly **94%** were eligible. The wall isn't the product. It's the **paperwork** — an estimated **2–5% of trade value** just to prove where a thing came from. Europe's Digital Product Passport is next.
>
> Meet Avonbrook: 45 people in Stratford, Ontario, who make good brackets and have **193 messy files** — PDFs, Excel, Word, emails, French supplier docs, scans and photos — and no compliance department.
>
> We read the whole pile. Here's where it comes out."

## 2 · The answer first (30s) — hosted desk on screen
- Open **https://avonbrook-origin-desk.vercel.app** on the projector.
> "The first question a real exporter asks isn't 'classify this file' — it's **'Can AMB-220 ship duty-free under CUSMA?'** We built the desk that answers it, with evidence.
> **Verdict: NOT YET.** 5 of 7 inputs proven. That honest no is what a compliance officer would actually say — and this desk is **live**: everything I show you, you can poke from your own phone right now."

## 3 · Phones-out moment (2 min) — *the moment that lands*
> "Don't take my word for it — take the URL, drop in any file you have. It reads it, sorts it, and explains why — on a real serverless Python function, not a recording."

- Hand the demo files to judges if phones stall. What they'll see: **"origin declaration — REFUSAL"** (Bayline's "does not certify origin" letter — planted trap caught), the party-planning file **parked as noise**, an HR export **blocked as PII**. *"Nothing is deleted. Noise is parked, people data is blocked — a compliance audit needs the whole story."*
- Click a **category bubble** → detail page: every file, why it landed there, and **what that sort costs by hand** (minutes × clerk rate) — *"half a day of a trained clerk; done while you picked up your phone."*

## 4 · The whole data room, from one phone (2 min) — the flagship beat
> "Judges aren't going to upload 193 files. So watch this — the actual Avonbrook data room, the whole 18.9-megabyte zip, going in from a **phone**."

- Select `99_Misc.zip` — the **browser unpacks it in-device**, streams it to the desk in ~2.5 MB chunks; watch the counter run to **`read 193 / 193`**.
- The **Instant build** card lands: 10+ categories, **refusals caught, PII blocked, duplicates flagged, ~382 files recognized against the corpus**, parts and suppliers named.
> "Every file got a verdict in under a minute, on a phone, in a browser. And the same honesty rules held: scans are flagged for OCR rather than guessed at, and everything — even the noise — is still visible."

## 5 · Evidence + the traps (2 min) — hosted full-run report
- Open **/report.html**:
> "One full pass over the folder: **153 records across 12 collections, 41 scans and photos OCR-read, and all 10 discrepancy checks fired.** Every record keeps the source file it came from — provenance travels with the value."
- Walk three checks: **HS 7326.90 vs 8431.39** (certification vs the customer's own PO/EDI), the **Korea MTR** (a photographed, heat-stamped mill report — our pipeline read it: a "US part" actually melted in Korea), and **INV-88412** (a possible double payment).
> "Two EDI records failed validation and we show them as failed. A tool that silently repairs your data is a tool you can't trust at customs."

## 6 · Human in the loop (1 min) — on the desk
- **Confirm HS code** step → suggestions with reasons; confirm one → logged with **name + timestamp** in the approvals log. *"The AI drafts, sorts, flags. **A person decides.** That's not a disclaimer — it's the design."*
- **Sign & download** → the passport draft with a demo signature. *"That's the end-state: trade-ready output a human signed."* (The real file is honestly labeled `Draft — pending verification`.)
- AMB-230 passport tab: **9 of 14 fields backed by documents, 5 stated open**, behind a QR pointing at the live page. *"An EU buyer scans this off the crate, and every green field traces to a document."*

## 7 · Track 3 handoff (2 min, TK3)
- "Everything you just saw — classifier, provenance, verified-flags, English **and** French — is **one evidence base**. Same 193 files power the ISO 9001 side." → hand over.
- **TK3 owns this beat:** readiness map for clauses 4–10, the prioritized gap list, drafted procedures, and the human-quality-professional sign-off. Crosswalk callback: *"one supplier certificate — CUSMA origin proof on our side, clause 8.4 evidence on theirs."*

## 8 · Close (45s)
> "Zero API keys in what you just used — deterministic parsers and OS OCR, auditable end to end, every claim on screen traces to a document. A small manufacturer's trade data becomes usable in an afternoon instead of a quarter.
>
> Repo's public, the site's live, and the passport's QR works — **try it from your seat.**"

## Q&A ammo (pocket)
- **"Why not just let an LLM read everything?"** → provenance and determinism; the optional LLM tier (Spur GLM 5.3) drafts narrative, never values.
- **"Can it break?"** → try: 2,000-file / 600 MB zip caps, zip-bomb guards, Office files parsed as documents (never exploded), French-only datasheets flagged not faked, >4.5 MB singles skipped *honestly* on the hosted pass.
- **"What's the cost story?"** → the sort pass: clerk-hours → seconds (visible on category pages); sponsor's own figure: rules-of-origin paperwork ≈ **2–5% of trade value**; ISO 9001 for a small shop ≈ **US$6–25k** all-in.
- **"Where does the data live?"** → with the company — folder or vault; the hosted example carries derived values + provenance only, never source files. That's the sponsor's own design rule ("the company stays in control of its data").
- **Judges' phones stall?** → the report page and desk tell the same story with zero interactivity.

## Timing
Hook 0:30 · answer 0:30 · phones 2:00 · big zip 2:00 · report/traps 2:00 · human-approve 1:00 · TK3 2:00 · close 0:45 → **~10 min + Q&A buffer. Track 2 owns 8 of the 10 minutes.**
