"""
Find and verify founder emails without paid APIs.

    pip install dnspython            # optional, falls back to DNS-over-HTTPS
    python scripts/find_emails.py                 # all founders
    python scripts/find_emails.py --limit 10      # a small real sample
    python scripts/find_emails.py --no-smtp       # MX + public-page checks only
    python scripts/build_db.py                    # fold results into the app

How it works, per founder (cheapest signal first, stop as soon as we're sure):

 1. Public pages: fetch the company's home/about/contact/team pages and pick
    up any address on the company domain. If one of our candidates appears
    verbatim, that's the strongest free signal ("found_public").
 2. MX lookup: no MX record -> the domain can't receive mail, stop.
    The MX host also tells us the provider (Google Workspace, Microsoft 365,
    Zoho...). That matters because Google and Microsoft reject unknown
    mailboxes at the RCPT stage, which is what makes step 3 work.
 3. Catch-all test: ask the mail server whether a random, surely-fake
    address exists. If it says yes, the server accepts everything and
    can't confirm anyone ("accept_all"). We keep the most likely pattern
    and mark it risky instead of pretending it's verified.
 4. SMTP RCPT probe: for each candidate (most likely pattern first) open a
    connection, say HELO, MAIL FROM, RCPT TO:<candidate> and QUIT. No email
    is ever sent. 250 = mailbox exists ("valid"). 550 = no such user.
 5. Once one founder at a domain is valid, the pattern is reused for that
    domain's other founders, so later checks need one probe, not eight.

Caveats, stated honestly:
 * Outbound port 25 is blocked on most home ISPs and many clouds. Run the
   SMTP step from a VPS/network that allows it, or use --no-smtp and send
   the shortlist to a paid verifier (costs are in the Methodology Doc).
 * Probe politely: one connection at a time, a pause between domains, and a
   real HELO name. Hammering servers gets your IP blocklisted.
 * Final truth is the first real send: bounces get recorded in the tracker
   and the address is marked invalid.
"""
import argparse
import json
import random
import re
import smtplib
import socket
import string
import sys
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB = ROOT / "src" / "data" / "startups.json"
OUT = ROOT / "data" / "email_results.json"

HELO_NAME = "verify.local"          # change to a domain you control
MAIL_FROM = "probe@verify.local"    # change to an address you control
PAGES = ["", "about", "about-us", "contact", "team", "company"]
EMAIL_RE = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
# Many Indian startup sites sit behind Cloudflare, which hides addresses as
# "[email protected]" and stores them XOR-encoded in data-cfemail="..." or
# /cdn-cgi/l/email-protection#<hex>. In my spot check of six startup contact
# pages, half used this, so a plain regex misses them.
CF_RE = re.compile(r'(?:data-cfemail="|email-protection#)([0-9a-fA-F]{6,})')


def decode_cfemail(hexstr: str) -> str:
    key = int(hexstr[:2], 16)
    return "".join(chr(int(hexstr[i:i + 2], 16) ^ key) for i in range(2, len(hexstr), 2))


# ---------- DNS ----------
def mx_hosts(domain: str):
    try:
        import dns.resolver  # type: ignore
        answers = dns.resolver.resolve(domain, "MX", lifetime=8)
        return [str(r.exchange).rstrip(".") for r in sorted(answers, key=lambda r: r.preference)]
    except ImportError:
        pass
    except Exception:
        return []
    # Fallback: Google's DNS-over-HTTPS, works without extra packages.
    try:
        url = f"https://dns.google/resolve?name={domain}&type=MX"
        data = json.loads(urllib.request.urlopen(url, timeout=8).read())
        recs = [a["data"].split() for a in data.get("Answer", []) if a.get("type") == 15]
        return [h.rstrip(".") for _, h in sorted(recs, key=lambda r: int(r[0]))]
    except Exception:
        return []


def provider(mx: list) -> str:
    joined = " ".join(mx).lower()
    if "google" in joined:
        return "google_workspace"
    if "outlook" in joined or "microsoft" in joined:
        return "microsoft_365"
    if "zoho" in joined:
        return "zoho"
    return "other" if mx else "none"


# ---------- public pages ----------
def public_emails(domain: str):
    found = set()
    for page in PAGES:
        url = f"https://{domain}/{page}"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (research script)"})
            html = urllib.request.urlopen(req, timeout=8).read(400_000).decode("utf-8", "ignore")
        except Exception:
            continue
        emails = EMAIL_RE.findall(html) + [decode_cfemail(h) for h in CF_RE.findall(html)]
        for e in emails:
            if e.lower().endswith("@" + domain):
                found.add(e.lower())
        time.sleep(0.5)
    return found


# ---------- SMTP ----------
def rcpt(mx: str, address: str) -> int:
    """Return the SMTP code for RCPT TO, or -1 if we couldn't connect."""
    try:
        with smtplib.SMTP(mx, 25, timeout=12) as s:
            s.helo(HELO_NAME)
            s.mail(MAIL_FROM)
            code, _ = s.rcpt(address)
            return code
    except (socket.timeout, OSError, smtplib.SMTPException):
        return -1


def random_local(n=14):
    return "".join(random.choice(string.ascii_lowercase + string.digits) for _ in range(n))


def check_founder(founder, domain, mx, prov, known_pattern, public, use_smtp):
    cands = founder["email_candidates"]
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    base = {"mx_provider": prov, "checked_at": now}

    # 1. Seen on the company's own site.
    for c in cands:
        if c["address"] in public:
            return {**base, "best": c["address"], "status": "valid", "method": "found_public", "pattern": c["pattern"]}

    if not mx:
        return {**base, "best": None, "status": "invalid", "method": "no_mx"}

    if not use_smtp:
        ordered = sorted(cands, key=lambda c: c["pattern"] != known_pattern) if known_pattern else cands
        return {**base, "best": ordered[0]["address"], "status": "unknown", "method": "mx_only", "pattern": ordered[0]["pattern"]}

    # 3. Catch-all?
    fake = rcpt(mx[0], f"{random_local()}@{domain}")
    if fake == -1:
        return {**base, "best": cands[0]["address"], "status": "unknown", "method": "smtp_blocked", "pattern": cands[0]["pattern"]}
    if 200 <= fake < 300:
        ordered = sorted(cands, key=lambda c: c["pattern"] != known_pattern) if known_pattern else cands
        return {**base, "best": ordered[0]["address"], "status": "accept_all", "method": "smtp", "pattern": ordered[0]["pattern"]}

    # 4. Probe candidates, reusing a pattern already proven on this domain.
    ordered = sorted(cands, key=lambda c: c["pattern"] != known_pattern) if known_pattern else cands
    for c in ordered:
        code = rcpt(mx[0], c["address"])
        time.sleep(1.0)
        if 200 <= code < 300:
            return {**base, "best": c["address"], "status": "valid", "method": "smtp", "pattern": c["pattern"]}
    return {**base, "best": None, "status": "invalid", "method": "smtp"}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0, help="only the first N founders")
    ap.add_argument("--no-smtp", action="store_true", help="skip the SMTP probe")
    ap.add_argument("--no-web", action="store_true", help="skip fetching public pages")
    args = ap.parse_args()

    db = json.loads(DB.read_text(encoding="utf-8"))
    results = json.loads(OUT.read_text()) if OUT.exists() else {}
    done = 0
    for s in db["startups"]:
        domain = s["domain"]
        mx = mx_hosts(domain)
        prov = provider(mx)
        public = set() if args.no_web else public_emails(domain)
        known_pattern = None
        for f in s["founders"]:
            if args.limit and done >= args.limit:
                break
            r = check_founder(f, domain, mx, prov, known_pattern, public, not args.no_smtp)
            if r.get("status") == "valid":
                known_pattern = r.get("pattern")
            results[f["id"]] = r
            done += 1
            print(f"{f['name']:<28} {domain:<22} {prov:<17} {r['status']:<11} {r.get('best') or '-'}  ({r['method']})")
        if args.limit and done >= args.limit:
            break
        time.sleep(1.5)  # be polite between domains

    OUT.write_text(json.dumps(results, indent=1))
    stats = {}
    for r in results.values():
        stats[r["status"]] = stats.get(r["status"], 0) + 1
    print("\nSummary:", stats, f"-> {OUT.relative_to(ROOT)}  (now run scripts/build_db.py)")


if __name__ == "__main__":
    sys.exit(main())
