# Submitting in about 30 minutes

Do these in order. Each step says what you should see when it worked.

## 1. Run it on your laptop (5 min)
Install Node.js 20+ from nodejs.org, and Python 3 if you don't already have it.

```bash
cd commonground
npm install
npm test          # expect: pass 6, fail 0
npm run dev       # open http://localhost:5173
```
Click **Try the sample CV**, then go through Find people, Review & send and Track outreach. Put your own email on step 1 and do one **test send to yourself** from Gmail. A screenshot of that email is good proof.

## 2. Put it on GitHub (5 min)
1. On github.com, go to **New repository**, name it `commonground`, make it **Public**, and leave it empty (no README).
2. In the project folder:
```bash
git init
git add .
git commit -m "CommonGround: cold-email tool for Indian startup founders"
git branch -M main
git remote add origin https://github.com/<your-username>/commonground.git
git push -u origin main
```
You should see all the files on GitHub. `node_modules` and `dist` are left out on purpose.

## 3. Host it (5 min). Pick one.
**Vercel (easiest):** vercel.com → sign in with GitHub → **Add New → Project** → pick `commonground` → Framework: Vite, Build command `npm run build`, Output `dist` → **Deploy**. You get a link like `commonground-xyz.vercel.app`.

**GitHub Pages:** repo → **Settings → Pages → Source: GitHub Actions**. The included workflow runs the tests, builds and publishes on every push. Your link will be `https://<your-username>.github.io/commonground/`.

Open the link and run the sample CV once to check it works.

## 4. Verify a real sample of emails (10 min)
```bash
pip install dnspython
python3 scripts/find_emails.py --limit 20            # full check; needs outbound port 25
python3 scripts/build_db.py                          # folds results into the app
```
If every line says `smtp_blocked`, your ISP blocks port 25 (common on Jio and Airtel). Run this instead:
```bash
python3 scripts/find_emails.py --limit 20 --no-smtp  # MX + public pages only
```
Paste the **Summary** line into the "Sample run" line of the Methodology Doc, and say honestly which mode you ran. Commit and push again so the hosted app shows the new statuses.

## 5. The Methodology Doc (5 min)
Export it to Google Docs → **Share → General access: Anyone with the link → Viewer**. Replace the placeholders for the tool link and repo link (in the Links section and in the README).

## 6. The form
- Tool: your Vercel or Pages link
- GitHub: your repo link
- Methodology Doc: the Google Doc link
- Database & founder-email note: paste `docs/SUBMISSION_NOTES.md`
- Hours: put your honest number

Before the walkthrough call, read `docs/WALKTHROUGH.md` and change one small thing yourself, for example a weight in `src/lib/match.js`, so you've actually worked in the code.
