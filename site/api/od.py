"""od.py — Origin Desk shared API core (serverless-safe copy of app.py's analyze engine).

Runs on Vercel Python functions. No macOS OCR, no subprocess, no filesystem state:
scans are honestly flagged; verified flips live in /tmp for the instance's lifetime.
Kept in sync with the local app.py engine (same rules, same outputs).
"""
import hashlib
import io
import re
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"   # site/data (bundled)

RE_SUPPLIERS = [
    (r"Ridgeharbour", "Ridgeharbour Steel Service Inc. (Hamilton, ON, Canada)"),
    (r"Bayline", "Bayline Industrial Supply (Mississauga, ON, Canada)"),
    (r"Jorvantek|Taichung", "Jorvantek Components (Taichung, Taiwan)"),
    (r"Kestwood", "Kestwood Fastener Co. (Sterling Heights, MI, USA)"),
    (r"Quillmont", "Quillmont Industrial Supply (Kitchener, ON, Canada)"),
    (r"Alumarel|Saint-Hyacinthe", "Alumarel inc. (Saint-Hyacinthe, QC, Canada)"),
    (r"Valdora|Saltillo", "Maquinados Técnicos Valdora (Saltillo, México)"),
    (r"Brennick", "Brennick Material Handling (Toledo, OH, USA) - CUSTOMER"),
    (r"Harrowgate", "Harrowgate Agri-Systems (Woodstock, ON) - CUSTOMER"),
    (r"Lindqvist", "Lindqvist & Haag (Bremen, Germany) - EU CUSTOMER"),
]
NOISE_RX = re.compile(r"holiday party|lunch order|hockey pool|fantasy|fantaisie", re.I)
PII_RX = re.compile(r"DO_NOT_SHARE|home phone|birth \(month|employee contact|emp no", re.I)
QUALITY_RX = re.compile(r"iso ?9001|clause|nonconform|n\.?c\.?r|calibrat|audit|work instruction|corrective action|c\.a\.?r\.?|training matrix|management review|welding procedure", re.I)
CUSMA_RX = re.compile(r"cusma|usmca|origin criterion|country of origin|certification of origin|rules of origin|hts|tariff", re.I)
DPP_RX = re.compile(r"product passport|dpp|recycled content|carbon footprint|substances of concern", re.I)
INVOICE_RX = re.compile(r"\binvoice\b|\bfacture\b|\bfactura\b|amount due|total due", re.I)
PO_RX = re.compile(r"purchase order|bon de commande|\bp\.?o\.?\s?-?\s?\d", re.I)
BOM_RX = re.compile(r"bill of material|parts? list|qty per|component_item|cornière", re.I)
MTR_RX = re.compile(r"mill test|material test|\bmtr\b|heat ?(no|number)|melted and manufactured", re.I)
FR_RX = re.compile(r"\b(fournisseur|certificat|usine|facture|cornière|acier|tôle)\b", re.I)
CERT_RX = re.compile(r"\bcertificat(e|ion)?s?\b|\bcertificates?\b|fiche technique|d[eé]claration", re.I)
PART_RX = re.compile(r"\b(?:AMB-\d{3}|RM-[A-Z]{2,8}-[A-Z0-9]+|PC-[A-Z]{2,}-[A-Z0-9]+|HW-[A-Z0-9-]+|CN-[A-Z0-9-]+|BMH-[A-Z0-9-]+|LH-SB-\d+)\b")
DOCNO_RX = re.compile(r"\b(?:INV-\d{2}-\d+|BAY-\d+|KF-\d+|QIS-INV-\d+|JVT-CI-\d+|CU-\d{2}-\d+|FA-\d{2}-\d+|VAL-[A-Z]-\d+|HAG-PO-\d+|450\d{7}|PO-\d{2}-\d+|SO-\d{2}-\d+|NCR-\d+-\d+|CAR-\d+-\d+|QP-\d+|WPDS-\d+)\b", re.I)
HS_RX = re.compile(r"\b(\d{4}\.\d{2})\b")

ZIP_MAGIC = (b"PK\x03\x04", b"PK\x05\x06", b"PK\x07\x08")
ZIP_LIMITS = {"files": 2000, "total_bytes": 600 * 1024 * 1024, "per_file": 40 * 1024 * 1024, "depth": 3}
OFFICE_CONTAINER_EXT = {".xlsx", ".xlsm", ".xlsb", ".docx", ".pptx", ".dotx", ".odt",
                        ".ods", ".odp", ".epub", ".jar", ".apk", ".whl"}

BOM_BY_INPUT = {}
MD5_TO_PATHS = {}


def load_refs():
    """Cross-reference maps bundled with the site (data/od-refs.json)."""
    global BOM_BY_INPUT, MD5_TO_PATHS
    p = DATA_DIR / "od-refs.json"
    if not p.exists():
        return
    refs = __import__("json").loads(p.read_text())
    BOM_BY_INPUT = refs.get("bom", {})
    MD5_TO_PATHS = refs.get("md5", {})


def extract_text(name, data):
    sfx = Path(name).suffix.lower()
    meta = {}
    if sfx == ".pdf":
        import pdfplumber
        try:
            with pdfplumber.open(io.BytesIO(data)) as pdf:
                meta["pages"] = len(pdf.pages)
                meta["textless"] = sum(1 for p in pdf.pages[:2] if len((p.extract_text() or "").strip()) < 30) > 0
                return "\n".join((p.extract_text() or "") for p in pdf.pages[:3]), meta
        except Exception as e:
            return f"(unreadable pdf: {e})", meta
    if sfx in (".xlsx", ".xlsm"):
        import openpyxl
        try:
            wb = openpyxl.load_workbook(io.BytesIO(data), read_only=True, data_only=True)
            meta["sheets"] = wb.sheetnames
            chunks = []
            for name_ in wb.sheetnames[:3]:
                chunks.append(f"[sheet {name_}]")
                for i, row in enumerate(wb[name_].iter_rows(values_only=True)):
                    if i > 8:
                        break
                    chunks.append(" | ".join(str(c) for c in row if c is not None)[:160])
            wb.close()
            return "\n".join(chunks), meta
        except Exception as e:
            return f"(unreadable xlsx: {e})", meta
    if sfx == ".docx":
        import docx
        try:
            d = docx.Document(io.BytesIO(data))
            return "\n".join(p.text for p in d.paragraphs[:60] if p.text.strip()), meta
        except Exception as e:
            return f"(unreadable docx: {e})", meta
    if sfx == ".eml":
        import email
        import email.policy
        msg = email.message_from_bytes(data, policy=email.policy.default)
        body = ""
        if msg.is_multipart():
            for part in msg.walk():
                if part.get_content_type() == "text/plain" and not part.get_filename():
                    body = str(part.get_content())
                    break
        else:
            body = str(msg.get_content())
        meta["header"] = f'{msg.get("From","")} | {msg.get("Subject","")}'
        return (meta["header"] + "\n" + body), meta
    if sfx in (".jpg", ".jpeg", ".png"):
        meta["needs_ocr"] = True   # serverless: no OCR available — flagged honestly
        try:
            from PIL import Image
            with Image.open(io.BytesIO(data)) as im:
                meta["pixels"] = list(im.size)
        except Exception:
            meta["unreadable_image"] = True
        return "", meta
    return data.decode("utf-8", errors="replace")[:4000], meta


def _safe_zip_rel(name):
    parts = [p for p in str(name).replace("\\", "/").split("/") if p not in ("", ".", "..")]
    return "/".join(parts)


def _strip_common_root(paths):
    if len(paths) < 2 or not all("/" in p for p in paths):
        return False
    return len({p.split("/", 1)[0] for p in paths}) == 1


def _looks_like_archive(fname, data):
    if fname.lower().endswith(".zip"):
        return True
    if data[:4] in ZIP_MAGIC:
        return Path(fname).suffix.lower() not in OFFICE_CONTAINER_EXT
    return False


def process_zip(data, inbox=None, prefix="", depth=0, budget=None):
    import zipfile
    budget = budget or {"files": 0, "bytes": 0}
    results = []
    try:
        zf = zipfile.ZipFile(io.BytesIO(data))
    except Exception as e:
        return [{"name": prefix or "archive", "error": f"unreadable archive: {e}"}]
    entries = []
    for info in zf.infolist():
        if info.is_dir():
            continue
        rel = _safe_zip_rel(info.filename)
        if not rel or rel.startswith("__MACOSX") or Path(rel).name == ".DS_Store":
            continue
        entries.append((rel, info))
    if depth == 0 and _strip_common_root([r for r, _ in entries]):
        entries = [(r.split("/", 1)[1], i) for r, i in entries]
    for rel, info in entries:
        budget["files"] += 1
        budget["bytes"] += info.file_size
        full_rel = f"{prefix}/{rel}" if prefix else rel
        if (budget["files"] > ZIP_LIMITS["files"] or budget["bytes"] > ZIP_LIMITS["total_bytes"]
                or info.file_size > ZIP_LIMITS["per_file"]):
            results.append({"name": full_rel, "error": "skipped: extraction limits exceeded"})
            continue
        try:
            content = zf.read(info)
        except Exception as e:
            results.append({"name": full_rel, "error": f"could not extract ({e})"})
            continue
        if full_rel.lower().endswith(".zip") and depth < ZIP_LIMITS["depth"]:
            results.extend(process_zip(content, inbox, "/".join(full_rel.split("/")[:-1]), depth + 1, budget))
            continue
        results.append(analyze(full_rel, content))
    return results


def analyze(name, data):
    text, meta = extract_text(name, data)
    digest = hashlib.md5(data).hexdigest()
    hay = (name + "\n" + text)
    low = hay.lower()
    tags = []
    for tag, rx in [("cusma", CUSMA_RX), ("dpp", DPP_RX), ("invoice", INVOICE_RX), ("po", PO_RX),
                    ("bom", BOM_RX), ("mtr", MTR_RX), ("quality_iso", QUALITY_RX), ("fr", FR_RX),
                    ("noise", NOISE_RX), ("pii", PII_RX), ("cert", CERT_RX)]:
        if rx.search(hay):
            tags.append(tag)

    parts = sorted(set(PART_RX.findall(hay)))
    docnos = sorted(set(DOCNO_RX.findall(hay)))
    supplier = next((label for pat, label in RE_SUPPLIERS if re.search(pat, hay)), None)
    is_image = Path(name).suffix.lower() in (".jpg", ".jpeg", ".png")

    dup = MD5_TO_PATHS.get(digest) or []
    own = str(name)
    recognized = False
    if dup:
        others = [p for p in dup if p and p != own and not p.endswith("/" + own)]
        if others:
            tags.append("duplicate")
            dup = others[:3]
        else:
            recognized = True
            dup = None

    part_hits = []
    for pn in parts:
        for row in BOM_BY_INPUT.get(pn, [])[:3]:
            part_hits.append({"part": pn, "used_in": row.get("parent"), "supplier": row.get("supplier"),
                              "origin": row.get("origin"), "qty": row.get("qty"), "uom": row.get("uom")})
    for pn in parts:
        if pn in BOM_BY_INPUT or any(h["part"] == pn for h in part_hits):
            continue
        if pn.startswith("AMB-"):
            part_hits.append({"part": pn, "used_in": None, "note": "exported product line (parent item)"})
        elif pn.startswith(("BMH-", "LH-SB-", "HAG-")):
            part_hits.append({"part": pn, "used_in": None, "note": "customer's part number for an Avonbrook product"})
        else:
            part_hits.append({"part": pn, "used_in": None, "note": "not in engineering BOM - check sales/EU order context"})

    if "pii" in tags:
        category, verdict = "PII - GOVERNANCE", ("Personal/employee data detected. Excluded from the corpus: "
                                                 "a compliance pipeline must never ingest or republish personnel data.")
    elif "noise" in tags:
        category, verdict = "noise - parked", "Personal/office content, no trade or quality signal. Parked - and shown, not silently dropped."
    elif "dpp" in tags:
        category, verdict = "EU DPP document", "Feeds Digital Product Passport fields (recycled content, carbon, substances of concern)."
    elif "mtr" in tags or (is_image and re.search(r"heat|mtr", low)):
        category, verdict = "mill certificate / MTR", "Origin evidence: mill test reports prove melt/cast country for a metal input."
    elif "cusma" in tags and any(k in low for k in ("certification of origin", "origin criterion", "supplier declaration")):
        if "does not certify the origin" in low or "ne certifie pas" in low:
            category, verdict = "origin declaration - REFUSAL", ("This declaration does NOT certify origin (distributor stock). "
                                                                 "Exactly the kind of honest gap the tracker must surface.")
        else:
            category, verdict = "certification of origin", "Certifies originating status of goods - compare against the importer's stated HTS."
    elif "cusma" in tags:
        category, verdict = "trade compliance doc", "Trade/compliance context (tariffs, broker, declarations)."
    elif "cert" in tags and re.search(r"certificat|certificate|fiche technique|d[eé]claration", (name + "\n" + hay[:400]).lower()):
        category, verdict = "supplier certificate / declaration", ("Certification or declaration from a supplier (origin, material, calibration, ISO status). "
                                                                    "Evidence for the CUSMA tracker AND the ISO 9001 readiness map - one document, two tracks.")
    elif QUALITY_RX.search(text) and "invoice" not in tags:
        category, verdict = "quality document (Track 3)", "ISO 9001 evidence: procedures, records, audits, calibration or training."
    elif "invoice" in tags:
        category, verdict = "invoice", "Supplier or customer invoice: value evidence for CUSMA input cost and AP tracking."
    elif "po" in tags:
        category, verdict = "purchase order", "Ties deliveries to an internal PO line - links input parts to buying records."
    elif "bom" in tags or any(h.get("used_in") for h in part_hits):
        category, verdict = "BOM / engineering", "Bill-of-materials content: defines which purchased inputs constitute each AMB part."
    elif is_image and not text.strip():
        category, verdict = "image / scan", "Photo or scan - no OCR available on the hosted demo; flagged, never guessed at."
    else:
        category = "other"
        verdict = "No strong trade/quality signal found - kept in the context bucket, human decides."

    if "fr" in tags and text.strip():
        verdict += " (French-language document - queued for the FR extraction pass, not dropped.)"

    confidence = 0.75 if category != "other" else 0.35
    if is_image:
        confidence = 0.5
    key_ver = hashlib.sha1(f"{category}|{docnos[0] if docnos else name}|{digest[:8]}".encode()).hexdigest()[:12]
    return {
        "name": name, "md5": digest, "size": len(data),
        "pages": meta.get("pages"), "sheets": meta.get("sheets"), "pixels": meta.get("pixels"),
        "needs_ocr": bool(meta.get("needs_ocr")), "ocr": False,
        "tags": tags, "category": category, "supplier_or_customer": supplier,
        "doc_numbers": docnos, "part_matches": part_hits,
        "snippet": re.sub(r"\s+", " ", text)[:240], "verdict": verdict,
        "confidence": confidence, "duplicate_of": dup if dup else None,
        "recognized_in_corpus": recognized, "verified": False, "verify_key": key_ver,
    }
