# CommonGround

A cold-email tool for reaching **founders of Indian startups**. You add your background, it finds the founders you share something with (same college, same past company, same hometown, same interests), ranks them, and writes each one a short email built only from true, shared facts. You review it, send it from your own inbox, and track what happens next.

It's modelled on [Mapped](https://mpped.com) (investment banking outreach). The difference is the data: CommonGround uses its own hand-built database of Indian startups and founders.

**Live demo:** _add your hosted link here_ · **Methodology:** _add your Google Doc link here_ · **Deploy guide:** [docs/DEPLOY.md](docs/DEPLOY.md)

![flow](docs/flow.png)

## What it does

| Step | Screen | What happens |
|---|---|---|
| 1 | **Your background** | Upload a CV (PDF or text) or paste it. It's parsed in the browser and pulls out colleges, companies, skills and interests. A few questions add your hometown, school, target role and one concrete achievement. The "What we read" panel lets you fix anything. |
| 2 | **Find people** | Every founder gets a score from explainable signals. You see a ranked list with role, startup, city and the connection ("IIT Kharagpur", "Ex-Flipkart", "Kolkata"). By default it shows one founder per startup, so you never cold-email three co-founders at once. |
| — | **Profile** | Click a founder for what you have in common, their experience, education, the company, the email and how sure we are of it, and source links. |
| 3 | **Review & send** | A draft of about 100 words per founder. A side panel lists each fact the email uses and where it came from. You can change the tone, lead with a different shared fact, or polish the wording with an on-device open-source model. Emails open pre-filled in Gmail, Outlook or your mail app. **Test mode is on by default**, so emails go to *you*. |
| 4 | **Track outreach** | A board from Drafted to Sent, Followed up, Replied, Call booked and Closed (with the outcome). Follow-up dates are set automatically. It has notes, a history and CSV export. |

## Run it

```bash
git clone <this repo> && cd commonground
npm install
npm run dev          # http://localhost:5173
```

Click **"Try the sample CV"** on the first screen for a full demo with a fictional profile.

Other commands:

```bash
npm test                         # core logic tests (Node's built-in runner)
npm run build                    # static build in dist/
python3 scripts/build_db.py      # rebuild src/data/startups.json from data/startups.source.json
python3 scripts/find_emails.py --limit 20   # find + verify founder emails (see below)
```

### Deploy (free)
It's a static site with no backend, so any static host works:
- **Vercel / Netlify:** import the repo. Build command `npm run build`, output `dist`.
- **GitHub Pages:** the included workflow (`.github/workflows/deploy.yml`) builds and publishes on every push to `main`. Turn on Pages → "GitHub Actions" in the repo settings.

## No API keys
- **CV parsing:** `pdf.js` in the browser plus rule-based extraction (`src/lib/extract.js`).
- **Matching and emails:** deterministic and explainable (`src/lib/match.js`, `src/lib/compose.js`).
- **Optional AI polish:** an open-source model (Llama 3.2 1B) runs **in your browser** through [WebLLM](https://github.com/mlc-ai/web-llm), or through a local [Ollama](https://ollama.com) if WebGPU isn't available. A fact-check step rejects any rewrite that adds a name, number or company that wasn't in the draft.
- **Sending:** compose links to your own mail client. Nothing is sent by the tool.
- **Storage:** your browser's localStorage. There's no server and no account.

## Data
- `data/startups.source.json` is the hand-curated source of truth: **49 startups, 97 founders**. Founder facts are included only where a public source confirms them, and each startup lists its source URLs.
- `scripts/build_db.py` validates it and produces `src/data/startups.json` for the app, plus `data/startups.csv` and `data/founders.csv`.
- `scripts/find_emails.py` finds and verifies founder emails with public pages, MX lookup, catch-all detection and an SMTP RCPT probe, which never sends mail. Results go to `data/email_results.json`, and `build_db.py` folds them back in. Until it runs, emails show as **"Pattern guess"** in the app.

## Project layout
```
src/
  App.jsx                 steps, state, persistence
  components/             Background, People, ProfileDrawer, Emails, Tracker, Chips
  lib/extract.js          CV -> facts
  lib/match.js            scoring + reasons
  lib/compose.js          facts -> email (+ provenance)
  lib/llm.js              optional WebLLM / Ollama polish + fact guard
  lib/send.js             Gmail / Outlook / mailto links, test mode
  lib/dictionaries.js     colleges, companies, skills, interests, city->state
  data/startups.json      generated database
data/                     curated source + CSV exports + email results
scripts/                  build_db.py, find_emails.py
tests/                    core.test.js
sample/                   fictional sample CV (txt + pdf)
docs/                     methodology notes, code walkthrough
```

## Privacy and safety
- Your CV never leaves your browser.
- Test mode is on by default, and turning it off asks for confirmation.
- Every email needs a manual "I've read this and it's true" tick before it can be opened for sending.
- No secrets live in this repo. If you add SMTP sending later, put credentials in `.env`, which is git-ignored (see `.env.example`).
