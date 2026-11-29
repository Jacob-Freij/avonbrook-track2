# Demo Script — Pitch (10–15 min, combined slot, Track 2 leads)

*Print or keep on phone. Freeze 3:00 PM — this script matches what's actually deployed/live. `TK3` = teammate's beat (they own the words).*

## 0 · Pre-flight (5 min before you present)
- [ ] Laptop: `http://localhost:8877/` (full desk) refreshed; LAN QR (`http://10.0.0.204:8877/qr.png`) handy
- [ ] Phone (your own): **https://avonbrook-origin-desk.vercel.app** open and hard-refreshed
- [ ] One browser tab on the hosted AMB-230 passport (`/passport.html`) for the QR moment
- [ ] A demo file pair ready to hand judges: `Bayline_Supplier_Declaration_May2026.pdf` + any photo
- If the wifi dies: everything except phone-upload runs on the laptop — say so and keep going.

## 1 · Hook (30s)
> "Last year, only about **38% of US imports from Canada** came in under CUSMA — even though roughly **94%** were eligible. The wall isn't the product. It's the **paperwork** — an estimated **2–5% of trade value** just to prove where a thing came from. Europe's Digital Product Passport is coming next.
>
> Meet Avonbrook: a 45-person shop in Stratford, Ontario. They make good brackets. Their data room is **193 messy files** — PDFs, Excel, Word, emails, French supplier docs, scans and photos — and that pile is why they'd ship without a claim rather than fight it.
>
> We read the whole pile. Here's where it comes out."

## 2 · The answer first (30s) — hosted desk on screen
- Open **https://avonbrook-origin-desk.vercel.app** on the projector.
- "The first question a real exporter asks isn't 'classify this file' — it's **'Can AMB-220 ship duty-free under CUSMA?'** We built the desk that answers it, with evidence.
- **Verdict: NOT YET.** 5 of 7 inputs proven. And that's a *feature* — the honest no is what a compliance officer would actually say."

## 3 · Try it — phones out (2 min) — *the moment that lands*
> "Don't take my word for it — the site you're looking at is live. Take out your phone, open this URL," *(show it)* ", and drop in any file you have — a PDF, an invoice, a photo. It reads it, sorts it, and tells you why — right here, from a real server, not a recording."

- Hand the two demo files to judges if phones stall.
- What they'll see on upload: **instant sort with reasons** — e.g. the Bayline declaration is caught as **"origin declaration — REFUSAL"** ("this letter does not certify origin — distributor stock"), the party-planning Excel is **parked as noise**, an HR export is **blocked as PII**. *"Nothing is deleted. Noise is parked, people data is blocked — a compliance audit needs the whole story."*
- Click a **category bubble** → detail page: every file, why it landed there, and **what that sorting would have cost by hand** (minutes × clerk rate) *"this pass takes a trained clerk half a day; the desk does it while you're picking up your phone."*

## 4 · Evidence + the traps we caught (3 min) — laptop, full desk `localhost:8877`
> "Back-of-room version — same brain, more muscle: folder drops, OCR, and full certification builds."

1. **Folder drop:** drag `99_Misc_extract` in → 193 files stream past, per-file verdicts. "Duplicates are recognized, not re-billed — same product, different filename."
2. **Scans and photos:** open a mill-test-report photo. "A photo of a heat-stamped MTR. We OCR it with the OS vision stack — no paid API — and it just became **origin evidence**: 304 SS, heat 2K4417, melted and manufactured in **Korea**." *(beat)* "Yes — that's a Korea part in a CUSMA claim. That's the trap, and it's exactly what a real reviewer needs to see."
3. **Build:** hit **"Make certification pages"** → tracker + passport pages with **59 evidence links** — every value one click from the document, page, and line it came from.
4. **Open AMB-230's EU passport** `/passport.html` — QR encodes the live URL. **9 of 14 fields backed by documents; 5 open fields stated honestly**, in the format an EU buyer would scan.
5. "One more honesty beat: two EDI records **failed validation and we show them as failed**. A system that silently repairs data is a system you can't audit."

## 5 · Human in the loop (1 min) — HS code on the hosted site
- **Confirm HS code** step → suggestions list: **7326.90** (CES certification, engineering) vs **8431.39** — *"the buyer's PO and EDI both use 8431.39 — the documents disagree with each other. We surface the conflict; a human decides."*
- Confirm it → logged with **name + timestamp** in the approvals log. "The AI can draft, sort, and flag. **A person approves** — that's not a disclaimer, it's the design."
- **Sign & download** → the passport draft page with a demo signature. *"That's the end-state: trade-ready output a human signed."* (For real: draft is labeled `Draft — pending verification`.)

## 6 · Track 3 handoff (2 min, TK3)
- "Everything you just saw — the classifier, the provenance, every-value-remembers-its-source, English **and** French — is **one evidence base**. Same 193 files power the ISO 9001 side." → hand the mic/turn to teammate.
- **TK3 — teammate fills/owns from here:** readiness map for clauses 4–10, the gap list, a drafted procedure or two, the human-quality-professional hand-off. Point back at the shared crosswalk: *"one supplier certificate — CUSMA origin proof on our side, clause 8.4 evidence on the quality side."*

## 7 · Close (45s)
> "Zero API keys in the demo you just used — deterministic parsers and OS OCR, auditable end to end, and every claim on screen traces to a document. A small manufacturer's trade data becomes **usable** in an afternoon instead of a quarter.
>
> The repo's public, the site's live — **scan the QR on the passport on your way out.** Shiva: we'd genuinely like your take on where the crosswalk layer should go next."

## Q&A ammo (keep in pocket)
- **"How much would this cost a real shop by hand?"** → sponsor deck: rules-of-origin paperwork ≈ **2–5% of trade value**; ISO 9001 all-in for a small shop ≈ **US$6–25k**. Our sort pass: clerk-day(s) → seconds.
- **"Can judges break it?"** → try it, please: 2,000-file/600MB zip caps, zip-bomb guard, office files parsed as documents never exploded, French-only datasheets flagged not faked.
- **"Why not LLM-only?"** → determinism is the audit trail; the optional LLM tier (Spur GLM 5.3) augments wording, never provenance. Demo runs **key-free** — nothing to rotate if wifi is hostile.
- **"Where's the data?"** → the company's folder or vault; we read, we don't hoard — "company stays in control of its data" is the sponsor's own rule.
- **Demo fails?** the route story: everything visible is also reproducible from the public repo in one command.

## Timing
Hook 0:30 · answer 0:30 · phones 2:00 · evidence 3:00 · human-approve 1:00 · TK3 2:00 · close 0:45 → **~10 min, 4 min Q&A buffer. Track 2 owns 8 of the 10 minutes.**
