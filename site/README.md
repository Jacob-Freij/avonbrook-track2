# Origin Desk — hosted site (Vercel) with a LIVE API

The site is **interactive**: the drop zone on the home page uploads to a real
Python function (`api/index.py` → Flask WSGI) that classifies files — so judges
can try it from their phones. The desk readout and the AMB-230 passport come
from the real pipeline output in `data/`.

Structure (this folder IS the Vercel project root):
```
api/index.py      Flask function: static pages + /api/classify, /api/verify, /api/state
api/od.py         shared classify engine (zip-safe; no OCR on serverless — flagged honestly)
index.html        the desk (live drop zone + verdict/proof/to-dos/inputs/HS/approvals)
passport.html     AMB-230 EU passport (runtime QR encodes its own public URL)
data/             real pipeline output (rerun ../make_site.py after a new build)
requirements.txt  Vercel installs these for the python function
vercel.json       rewrites /api/* into the single Flask function
```

## Deploy (first time, ~2 min)
```bash
cd site
npx vercel@latest deploy --prod
```
Log in when the browser opens; Vercel serves the static pages and builds the
Python function automatically. The printed URL is the judges' URL.

Alternative: vercel.com/new → import `Jacob-Freij/avonbrook-track2` →
set **Root Directory = `site`** → Deploy.

## After the demo / to take it down
Vercel dashboard → project → Settings → **Pause** (or delete).
There are no API keys to revoke: the hosted engine is deterministic and stateless
(uploads are read in memory, never stored).

## Hosted vs demo-table differences (by design)
- **OCR:** the hosted engine can't read scans (serverless has no OCR helper) — scans are
  flagged "needs OCR", never guessed at. The laptop desk runs macOS Vision OCR.
- **Folder builds / certification pages:** the big pipeline (triage → collections →
  CUSMA tracker + passport regeneration) runs at the demo table, not on Vercel.
- **Approvals:** hosted verify flips persist per warm instance only; the laptop desk
  persists them to disk.
- **Uploads:** the site posts ~2.5 MB per request (Vercel body cap is 4.5 MB);
  a whole .zip under that cap is unpacked server-side (nested zips included).

## After the pipeline re-runs on the laptop
```bash
.venv/bin/python run.py && .venv/bin/python make_site.py
git add site/data && git commit -m "data refresh" && (cd site && npx vercel deploy --prod)
```
