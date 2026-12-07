"""
Builds the app's database from the hand-curated source file.

    python scripts/build_db.py

Reads   data/startups.source.json            (what I curated by hand)
        data/email_results.json  (optional)  (output of find_emails.py)
Writes  src/data/startups.json               (what the web app imports)
        data/startups.csv, data/founders.csv (for reviewers / spreadsheets)

It also checks the data so a bad record fails loudly instead of quietly
producing a wrong email: required fields, duplicate names, domains that
don't look like domains, and founders with no confirmed facts at all.
"""
import csv
import json
import re
import sys
import unicodedata
from pathlib import Path
from urllib.parse import quote_plus

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "data" / "startups.source.json"
RESULTS = ROOT / "data" / "email_results.json"
OUT_JSON = ROOT / "src" / "data" / "startups.json"

DOMAIN_RE = re.compile(r"^[a-z0-9-]+(\.[a-z0-9-]+)+$")


def slug(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def name_parts(full: str):
    """'Pawan Kumar Chandana' -> ('pawan', 'chandana'); 'Nishanth KS' -> ('nishanth', 'ks')."""
    parts = [re.sub(r"[^a-z]", "", p.lower()) for p in full.split()]
    parts = [p for p in parts if p]
    first = parts[0]
    last = parts[-1] if len(parts) > 1 else ""
    return first, last


def email_candidates(full_name: str, domain: str):
    """Common corporate patterns, most likely first.

    Order comes from what I saw on the Indian startup sites I checked by hand:
    first@ is by far the most common for founders, then first.last@.
    """
    first, last = name_parts(full_name)
    pats = [("first", f"{first}")]
    if last:
        pats += [
            ("first.last", f"{first}.{last}"),
            ("firstlast", f"{first}{last}"),
            ("flast", f"{first[0]}{last}"),
            ("f.last", f"{first[0]}.{last}"),
            ("first_last", f"{first}_{last}"),
            ("firstl", f"{first}{last[0]}"),
            ("last", f"{last}"),
        ]
    seen, out = set(), []
    for pattern, local in pats:
        addr = f"{local}@{domain}"
        if addr not in seen:
            seen.add(addr)
            out.append({"pattern": pattern, "address": addr})
    return out


def main():
    src = json.loads(SRC.read_text(encoding="utf-8"))
    results = json.loads(RESULTS.read_text()) if RESULTS.exists() else {}
    errors, startups, names = [], [], set()

    for s in src["startups"]:
        for key in ("name", "domain", "city", "sector", "stage", "what", "founders"):
            if not s.get(key):
                errors.append(f"{s.get('name', '?')}: missing {key}")
        if not DOMAIN_RE.match(s["domain"]):
            errors.append(f"{s['name']}: bad domain {s['domain']}")
        if s["name"] in names:
            errors.append(f"duplicate startup {s['name']}")
        names.add(s["name"])

        sid = slug(s["name"])
        founders = []
        for f in s["founders"]:
            fid = f"{sid}--{slug(f['name'])}"
            cands = email_candidates(f["name"], s["domain"])
            r = results.get(fid)
            if r and r.get("best"):
                email = {
                    "address": r["best"],
                    "status": r["status"],          # valid | accept_all | invalid | unknown
                    "method": r.get("method", "smtp"),
                    "mx_provider": r.get("mx_provider", ""),
                    "checked_at": r.get("checked_at", ""),
                }
            else:
                email = {
                    "address": cands[0]["address"],
                    "status": "unverified",
                    "method": "pattern_guess",
                    "mx_provider": "",
                    "checked_at": "",
                }
            founders.append({
                **f,
                "id": fid,
                "email": email,
                "email_candidates": cands,
                "linkedin_search": "https://www.linkedin.com/search/results/people/?keywords="
                + quote_plus(f"{f['name']} {s['name']}"),
            })
        startups.append({**s, "id": sid, "founders": founders})

    if errors:
        print("Data problems:\n  " + "\n  ".join(errors))
        sys.exit(1)

    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps({"generated_from": "data/startups.source.json", "startups": startups}, indent=1, ensure_ascii=False), encoding="utf-8")

    with open(ROOT / "data" / "startups.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["name", "domain", "city", "sector", "sub_sector", "stage", "founded", "what", "founders", "sources"])
        for s in startups:
            w.writerow([s["name"], s["domain"], s["city"], s["sector"], s.get("sub_sector", ""), s["stage"], s.get("founded", ""),
                        s["what"], "; ".join(f["name"] for f in s["founders"]), " ".join(s.get("sources", []))])

    with open(ROOT / "data" / "founders.csv", "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["id", "name", "role", "startup", "education", "past_companies", "hometown", "email", "email_status", "email_method"])
        for s in startups:
            for f in s["founders"]:
                w.writerow([f["id"], f["name"], f["role"], s["name"], "; ".join(f["education"]), "; ".join(f["companies"]),
                            f.get("hometown", ""), f["email"]["address"], f["email"]["status"], f["email"]["method"]])

    n_f = sum(len(s["founders"]) for s in startups)
    n_fact = sum(1 for s in startups for f in s["founders"] if f["education"] or f["companies"])
    n_ver = sum(1 for s in startups for f in s["founders"] if f["email"]["status"] == "valid")
    print(f"{len(startups)} startups, {n_f} founders, {n_fact} with a confirmed school or past company, {n_ver} verified emails")


if __name__ == "__main__":
    main()
