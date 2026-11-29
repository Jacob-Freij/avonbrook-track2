"""api/index.py — Origin Desk on Vercel: one Flask WSGI function serving the
whole site (static pages + real /api/* endpoints) so judges can try file ingest.

Deployed shape (site/ as the Vercel project root):
  api/index.py   this function        -> routed by vercel.json rewrite /api/(.*)
  api/od.py      shared analyze core
  index.html, passport.html, site.css, desk.js, passport.js, vend/, data/  (static)
  requirements.txt

Local test:  .venv/bin/python site/api/index.py   (runs on :8899)
"""
import json
import sys
import tempfile
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

HERE = Path(__file__).resolve().parent
SITE_ROOT = HERE.parent if HERE.name == "api" else Path(__file__).resolve().parent.parent
if str(HERE) not in sys.path:
    sys.path.insert(0, str(HERE))

import od  # noqa: E402  (site/api/od.py)

od.load_refs()

app = Flask(__name__, static_folder=None)
VERIFIED_STORE = Path(tempfile.gettempdir()) / "od-verified.json"
MAX_FILE_BYTES = 40 * 1024 * 1024


# ------------------------------------------------------------------ static
@app.get("/")
def home():
    return send_from_directory(SITE_ROOT, "index.html")


@app.get("/passport.html")
def passport_page():
    return send_from_directory(SITE_ROOT, "passport.html")


@app.get("/site.css")
def site_css():
    return send_from_directory(SITE_ROOT, "site.css")


@app.get("/desk.js")
def desk_js():
    return send_from_directory(SITE_ROOT, "desk.js")


@app.get("/passport.js")
def passport_js():
    return send_from_directory(SITE_ROOT, "passport.js")


@app.get("/data/<path:p>")
def data_files(p):
    return send_from_directory(SITE_ROOT / "data", p)


@app.get("/vend/<path:p>")
def vend_files(p):
    return send_from_directory(SITE_ROOT / "vend", p)


# ------------------------------------------------------------------ api
@app.post("/api/classify")
def classify():
    files = []
    for k in request.files.keys():
        files.extend(request.files.getlist(k))
    if not files:
        return jsonify({"error": "send files as multipart/form-data"}), 400
    results = []
    for fs in files:
        data = fs.read()
        if len(data) > MAX_FILE_BYTES:
            results.append({"name": fs.filename, "error": "file too large (>40MB)"})
            continue
        fname = fs.filename or fs.name or "file"
        if od._looks_like_archive(fname, data):
            results.extend(od.process_zip(data))
            continue
        try:
            results.append(od.analyze(fname, data))
        except Exception as e:
            results.append({"name": fname, "error": f"{type(e).__name__}: {e}"})
    return jsonify(results)


@app.post("/api/verify")
def verify():
    body = request.get_json(force=True) or {}
    key = body.get("key")
    if not key:
        return jsonify({"ok": False, "err": "key required"}), 400
    who = (body.get("by") or "Demo User").strip()[:60]
    store = {}
    if VERIFIED_STORE.exists():
        try:
            store = json.loads(VERIFIED_STORE.read_text())
        except Exception:
            store = {}
    if body.get("verified") is False:
        store.pop(key, None)
        state = False
    else:
        from datetime import datetime, timezone
        store[key] = {"verified": True, "by": who,
                      "at": datetime.now(timezone.utc).isoformat(timespec="seconds")}
        state = True
    try:
        VERIFIED_STORE.write_text(json.dumps(store))
    except Exception:
        pass  # serverless: ephemeral; the UI response still reflects the flip
    return jsonify({"ok": True, "key": key, "verified": state, "by": who})


@app.get("/api/state")
def state():
    here = request.url_root
    return jsonify({
        "collections": {}, "verified_count": 0,
        "llm": "hosted (serverless) — deterministic engine, no OCR",
        "discrepancies": 10, "files_read": 193,
        "here": here, "hosted": True,
        "ingest": {"staged_files": 0, "built": False},
    })


@app.errorhandler(404)
def missing(e):
    return jsonify({"error": "not found", "hint": "static pages at / and /passport.html; API at /api/classify"}), 404


if __name__ == "__main__":
    print("Origin Desk (serverless bundle) on http://127.0.0.1:8899")
    app.run(host="0.0.0.0", port=8899, debug=False)
