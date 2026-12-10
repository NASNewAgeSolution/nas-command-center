import base64
import json
import os
import re
import shutil
import mimetypes
import webbrowser
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from datetime import datetime, timedelta
from urllib.parse import urlparse, parse_qs, unquote

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"
DATA_DIR = BASE_DIR / "data"
DOCS_DIR = DATA_DIR / "documents"
DATA_DIR.mkdir(parents=True, exist_ok=True)
DOCS_DIR.mkdir(parents=True, exist_ok=True)
DB_FILE = DATA_DIR / "nas_dashboard_db.json"

PRELOAD_PDF_DIR = Path(r"C:\Users\StephanEngelbrecht\.gemini\antigravity\scratch\NAS_IT_Management_Packages")

PRELOAD_DOCS_META = [
    ("NAS_IT_Essential_Package.pdf", "NAS IT Essential Package (Tier 01)", "Rate Cards & Packages", "Standalone Managed IT — R349/user/mo (Excl. VAT). Includes RMM, patching, DNS & licence admin."),
    ("NAS_IT_Business_Package.pdf", "NAS IT Business Package (Tier 02 — Recommended)", "Rate Cards & Packages", "Standalone Managed IT — R549/user/mo (Excl. VAT). Includes 0.5 hr/user pooled remote helpdesk."),
    ("NAS_IT_Complete_Package.pdf", "NAS IT Complete Package (Tier 03 — Priority)", "Rate Cards & Packages", "Standalone Managed IT — R849/user/mo (Excl. VAT). Priority SLA, setups, Win 11 upgrades & monthly on-site."),
    ("NAS_AdHoc_IT_Services_and_CallOut_Rate_Card.pdf", "NAS Ad-Hoc IT Services, Tasks & Call-Out Rate Card", "Rate Cards & Packages", "Non-contract hourly rates, call-out fees, laptop setups, Win 11 upgrades, CCTV, Wi-Fi, Biometrics & Web Care.")
]

def seed_preloaded_documents():
    docs = []
    today = datetime.now().strftime("%Y-%m-%d")
    for idx, (fname, title, cat, notes) in enumerate(PRELOAD_DOCS_META, start=1):
        src = PRELOAD_PDF_DIR / fname
        if src.is_file():
            dst = DOCS_DIR / fname
            shutil.copy2(src, dst)
            docs.append({
                "id": f"doc-seed-{idx}",
                "title": title,
                "filename": fname,
                "storedName": fname,
                "category": cat,
                "notes": notes,
                "size": dst.stat().st_size,
                "uploadedAt": today
            })
    return docs

def get_default_db():
    today = datetime.now().strftime("%Y-%m-%d")
    in_3_days = (datetime.now() + timedelta(days=3)).strftime("%Y-%m-%d")
    in_7_days = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d")
    in_18_days = (datetime.now() + timedelta(days=18)).strftime("%Y-%m-%d")
    in_45_days = (datetime.now() + timedelta(days=45)).strftime("%Y-%m-%d")

    return {
        "settings": {
            "pin": "NAS2026",
            "ownerName": "Stephan Engelbrecht",
            "companyName": "New Age Solutions (NAS)"
        },
        "jobs": [
            {
                "id": "job-101",
                "title": "New Employee Laptop Setup + Win 10 to 11 Upgrade",
                "client": "Apex Legal Inc.",
                "category": "Ad-Hoc / Once-Off",
                "status": "In Progress",
                "priority": "High",
                "dueDate": today,
                "value": 2550,
                "progress": 60,
                "notes": [
                    {"ts": f"{today} 08:30", "text": "Confirmed laptop hardware meets TPM 2.0 & Win 11 requirements."},
                    {"ts": f"{today} 10:15", "text": "New laptop M365 & OneDrive configured; starting Win 11 in-place upgrade."}
                ],
                "createdAt": today
            },
            {
                "id": "job-102",
                "title": "Microsoft 365 & Acronis Backup Onboarding (12 Users)",
                "client": "Kestrel Accounting Group",
                "category": "Cyber Resilience",
                "status": "Pending",
                "priority": "High",
                "dueDate": in_3_days,
                "value": 11988,
                "progress": 15,
                "notes": [
                    {"ts": f"{today} 09:00", "text": "Signed NAS Business Secure proposal. Awaiting Global Admin access."}
                ],
                "createdAt": today
            },
            {
                "id": "job-103",
                "title": "DNS, SPF/DKIM/DMARC & Domain Renewal Setup",
                "client": "ProBuild Engineering",
                "category": "IT Management",
                "status": "Completed",
                "priority": "Medium",
                "dueDate": today,
                "value": 850,
                "progress": 100,
                "notes": [
                    {"ts": f"{today} 11:00", "text": "All DNS records verified via MXToolbox. Client confirmed email deliverability."}
                ],
                "createdAt": today
            }
        ],
        "leads": [
            {
                "id": "lead-201",
                "name": "Johan van der Merwe",
                "company": "Vdm & Associates Attorneys",
                "companyType": "Legal / Law Firm",
                "email": "johan@vdmattorneys.co.za",
                "phone": "082 555 1234",
                "users": 12,
                "status": "Interested",
                "interests": ["NAS IT Business", "NAS Business Secure", "Website Care"],
                "nextFollowUp": today,
                "estMonthly": 16720,
                "notes": [
                    {"ts": f"{today} 09:45", "text": "Had intro call. Very interested in IT Business + Cyber Business Secure 10% bundle. Requested PDF rate card."}
                ],
                "createdAt": today
            },
            {
                "id": "lead-202",
                "name": "Dr. Lerato Mokoena",
                "company": "Sandton Family Dental",
                "companyType": "Medical / Healthcare",
                "email": "practice@sandtondental.co.za",
                "phone": "076 444 8899",
                "users": 8,
                "status": "To Reach Out",
                "interests": ["NAS IT Complete", "NAS Essential (Cyber)"],
                "nextFollowUp": today,
                "estMonthly": 11145,
                "notes": [
                    {"ts": f"{today} 08:00", "text": "Referred by existing client. Needs POPIA-compliant backups and monthly on-site IT support."}
                ],
                "createdAt": today
            },
            {
                "id": "lead-203",
                "name": "David Naidoo",
                "company": "Highveld Logistics (Pty) Ltd",
                "companyType": "Logistics & Fleet",
                "email": "david@highveldlogistics.co.za",
                "phone": "083 777 4512",
                "users": 18,
                "status": "Reached Out",
                "interests": ["NAS IT Business", "Ad-Hoc / Once-Off"],
                "nextFollowUp": in_3_days,
                "estMonthly": 9882,
                "notes": [
                    {"ts": f"{today} 11:20", "text": "Sent intro email + NAS IT Business PDF. Follow up on Thursday morning."}
                ],
                "createdAt": today
            }
        ],
        "tasks": [
            {
                "id": "task-301",
                "title": "Call Johan (Vdm Attorneys) to walk through 10% IT + Cyber bundle quote",
                "dueDate": today,
                "priority": "High",
                "done": False
            },
            {
                "id": "task-302",
                "title": "Reach out to Dr. Lerato Mokoena (Sandton Family Dental) via WhatsApp & email",
                "dueDate": today,
                "priority": "High",
                "done": False
            },
            {
                "id": "task-303",
                "title": "Review Acronis backup health dashboard for all active clients",
                "dueDate": today,
                "priority": "Medium",
                "done": True
            },
            {
                "id": "task-304",
                "title": "Send monthly patch compliance reports for IT Management clients",
                "dueDate": in_7_days,
                "priority": "Low",
                "done": False
            }
        ],
        "renewals": [
            {
                "id": "ren-401",
                "client": "ProBuild Engineering",
                "item": "probuildeng.co.za Domain & SSL",
                "type": "Domain / SSL",
                "renewalDate": in_18_days,
                "notes": "Auto-renew check & invoice client"
            },
            {
                "id": "ren-402",
                "client": "Kestrel Accounting Group",
                "item": "Microsoft 365 Business Standard (12 seats)",
                "type": "M365 Licences",
                "renewalDate": in_45_days,
                "notes": "Annual CSP renewal — confirm seat count before renewal"
            }
        ],
        "documents": seed_preloaded_documents()
    }

def load_db():
    if not DB_FILE.exists():
        db = get_default_db()
        save_db(db)
        return db
    try:
        with open(DB_FILE, "r", encoding="utf-8") as f:
            db = json.load(f)
        if "documents" not in db:
            db["documents"] = seed_preloaded_documents()
            save_db(db)
        else:
            # Refresh any seeded PDFs if updated on disk
            for doc in db["documents"]:
                if doc.get("id", "").startswith("doc-seed-"):
                    src = PRELOAD_PDF_DIR / doc["filename"]
                    dst = DOCS_DIR / doc["storedName"]
                    if src.is_file() and (not dst.is_file() or src.stat().st_mtime > dst.stat().st_mtime):
                        shutil.copy2(src, dst)
                        doc["size"] = dst.stat().st_size
        return db
    except Exception:
        db = get_default_db()
        save_db(db)
        return db

def save_db(data):
    tmp = DB_FILE.with_suffix(".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)
    os.replace(tmp, DB_FILE)

def safe_filename(name):
    base = os.path.basename(name or "document")
    cleaned = re.sub(r"[^A-Za-z0-9._\- ]+", "_", base).strip()
    return cleaned or "document"

class NASHandler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def _send_json(self, obj, status=200):
        raw = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        if path == "/api/db":
            return self._send_json(load_db())
        if path == "/api/config":
            return self._send_json({"mode": "local", "supabaseUrl": "", "supabaseAnonKey": ""})
        if path == "/api/health":
            return self._send_json({"ok": True, "dbFile": str(DB_FILE)})

        if path.startswith("/api/documents/file/"):
            stored = unquote(path[len("/api/documents/file/"):])
            target = (DOCS_DIR / os.path.basename(stored)).resolve()
            if not str(target).startswith(str(DOCS_DIR.resolve())) or not target.is_file():
                self.send_error(404, "Document not found")
                return
            ctype, _ = mimetypes.guess_type(str(target))
            if not ctype:
                ctype = "application/octet-stream"
            data = target.read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(data)))
            disp = "attachment" if qs.get("download", ["0"])[0] == "1" else "inline"
            self.send_header("Content-Disposition", f'{disp}; filename="{target.name}"')
            self.end_headers()
            self.wfile.write(data)
            return

        if path == "/" or path == "":
            path = "/index.html"

        target = (PUBLIC_DIR / path.lstrip("/")).resolve()
        if not str(target).startswith(str(PUBLIC_DIR.resolve())) or not target.is_file():
            self.send_error(404, "Not Found")
            return

        ctype, _ = mimetypes.guess_type(str(target))
        if not ctype:
            ctype = "application/octet-stream"
        data = target.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        path = urlparse(self.path).path
        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length > 0 else b"{}"
        try:
            payload = json.loads(body.decode("utf-8"))
        except Exception:
            return self._send_json({"error": "Invalid JSON"}, status=400)

        if path == "/api/db":
            save_db(payload)
            return self._send_json({"ok": True})

        if path == "/api/documents/upload":
            raw_b64 = payload.get("dataBase64", "")
            orig_name = safe_filename(payload.get("filename", "document.pdf"))
            if "," in raw_b64:
                raw_b64 = raw_b64.split(",", 1)[1]
            try:
                file_bytes = base64.b64decode(raw_b64)
            except Exception:
                return self._send_json({"error": "Invalid file encoding"}, status=400)

            stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            stored_name = f"{stamp}_{orig_name}"
            dst = DOCS_DIR / stored_name
            dst.write_bytes(file_bytes)

            db = load_db()
            doc_rec = {
                "id": f"doc-{int(datetime.now().timestamp() * 1000)}",
                "title": (payload.get("title") or orig_name).strip(),
                "filename": orig_name,
                "storedName": stored_name,
                "category": payload.get("category") or "Other",
                "notes": (payload.get("notes") or "").strip(),
                "size": len(file_bytes),
                "uploadedAt": datetime.now().strftime("%Y-%m-%d")
            }
            db.setdefault("documents", []).insert(0, doc_rec)
            save_db(db)
            return self._send_json({"ok": True, "document": doc_rec})

        if path == "/api/documents/delete":
            doc_id = payload.get("id")
            db = load_db()
            docs = db.get("documents", [])
            target_doc = next((d for d in docs if d.get("id") == doc_id), None)
            if target_doc:
                fpath = DOCS_DIR / os.path.basename(target_doc.get("storedName", ""))
                if fpath.is_file():
                    fpath.unlink(missing_ok=True)
                db["documents"] = [d for d in docs if d.get("id") != doc_id]
                save_db(db)
            return self._send_json({"ok": True})

        if path == "/api/reset":
            db = get_default_db()
            save_db(db)
            return self._send_json(db)

        return self._send_json({"error": "Unknown endpoint"}, status=404)

def main():
    port = int(os.environ.get("NAS_PORT", "8765"))
    load_db()
    server = HTTPServer(("127.0.0.1", port), NASHandler)
    url = f"http://127.0.0.1:{port}"
    print(f"NAS Command Center running at {url}")
    print(f"Database file: {DB_FILE}")
    print(f"Documents dir: {DOCS_DIR}")
    if os.environ.get("NAS_OPEN_BROWSER", "0") == "1":
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down NAS Command Center.")
        server.server_close()

if __name__ == "__main__":
    main()
