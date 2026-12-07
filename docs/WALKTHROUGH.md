# Code walkthrough (for the interview)

Read this before the walkthrough call. It follows a request through the code and lists the questions you're likely to get.

## 1. The flow in one paragraph
`App.jsx` holds all state (profile, selected founders, drafts, tracker, test mode) and saves it to localStorage through `useStored` in `lib/store.js`. Step 1 (`Background.jsx`) turns a CV into a `profile` with `lib/extract.js`. Step 2 (`People.jsx`) calls `rankFounders()` in `lib/match.js`, which scores every founder in `src/data/startups.json` and returns a reason for each point. Step 3 (`Emails.jsx`) calls `buildEmail()` in `lib/compose.js`, which turns those reasons into sentences, and can optionally polish them with `lib/llm.js`. Sending goes through compose links in `lib/send.js`. Step 4 (`Tracker.jsx`) is a status board where each change goes through `logStatus()`.

## 2. File by file

**`lib/extract.js`.** It splits the CV into sections by heading (Education, Experience, Skills, Interests). Then it searches each section for known aliases from `lib/dictionaries.js`, so "IIT KGP", "IIT Kharagpur" and "Indian Institute of Technology Kharagpur" all become `IIT Kharagpur`. Two regexes also catch employers that aren't in the dictionary ("Intern at Acme Labs"). PDFs are read with pdf.js, and lines are rebuilt from y-coordinates so the section headings survive.
*Why rules and not an LLM?* It's instant, free and works offline, and every fact can be traced to a word in the CV. Rules miss some things, so the user reviews everything on the "What we read" panel.

**`lib/match.js`.** `scoreFounder()` adds weighted reasons:
same college 40, same school 35, same company 35, same hometown 20, same state 10, same IIT/BITS/NIT family 8, shared interest 10 each (max 2), preferred sector 15, skills that fit the startup's tags 4 each (max 3), preferred city 6, preferred stage 4.
Personal connections outweigh company fit because they're what make someone reply. `rankFounders()` keeps the best-connected founder per startup by default. Ties go to the founder we know more about, then to the CEO.

**`lib/compose.js`.** The structure is: greeting, hook (strongest personal connection, plus a second one if there is one), why this company (from the startup's `pitch`), about me (headline plus one proof point the user typed), a small ask, and the signature. Each sentence goes through `use(text, source)`, which records where it came from. That record is the "Facts used" panel. If there's no shared connection, the hook is neutral and doesn't invent one. "Another angle" cycles which shared fact leads.

**`lib/llm.js`.** This is optional. It runs WebLLM (Llama 3.2 1B, in the browser on WebGPU) or Ollama locally. `checkFacts()` compares capitalised words and numbers before and after the rewrite. If the model added any, the rewrite is rejected and the template draft stays.

**`lib/send.js`.** Builds Gmail, Outlook and mailto links. In test mode the recipient becomes the user's own address and the subject is prefixed `[TEST → founder@domain]`.

**`scripts/build_db.py`.** Validates the curated JSON, generates email candidates (first@, first.last@, firstlast@, flast@ …), merges any verification results, and writes the app JSON and the CSVs.

**`scripts/find_emails.py`.** For each founder: public pages, then MX lookup, then a catch-all test, then an SMTP `RCPT TO` probe. Once a pattern is proven for a domain, it's reused for that domain's other founders.

## 3. Questions you'll probably get

- **"Why no backend?"** Nothing needs one yet. The data is small and public, personal data stays on the user's device, hosting is free, and there are no keys to leak. The first thing I'd add a backend for is shared, regularly refreshed data, not the UI.
- **"How do you keep emails true?"** The email can only be built from reasons the matcher found or from fields the user typed, and each sentence shows its source. The AI step can only rephrase, and a guard rejects new names or numbers. The user must tick "I've read this and it's true" before sending.
- **"How sure are you about the emails?"** Each one has a status: pattern guess, MX ok, verified by SMTP, accept-all (can't be verified), or invalid. Bounces from real sends are the final check.
- **"What breaks at scale?"** Hand curation and a JSON file. At about 10k startups I'd move data to a database behind a small API, add scheduled refreshes, and replace the dictionaries with an embedding-based matcher, while keeping the reason list.
- **"Why one founder per startup?"** Three identical cold emails to co-founders look like spam and burn the relationship. You can switch it off.
- **"Why didn't you scrape LinkedIn?"** It's against their terms and unreliable. I used company "About" pages, founder interviews and reputable press, and I left fields empty when I couldn't confirm them.
- **"What would you change in the scoring?"** Learn the weights from outcomes. The tracker already records replies, so after a few hundred sends you can fit which signals actually predict a reply.
