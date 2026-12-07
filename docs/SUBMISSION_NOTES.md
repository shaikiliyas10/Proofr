# Short note for the submission form ("Your database and founder-email approach")

**Database:** 49 Indian startups and 97 founders, curated by hand. I picked companies I'd want to work at: India-based, profitable or funded and growing, interesting engineering problems (AI and dev tools, payments infra, deeptech, consumer at India scale), and still private. Founders and roles come from each company's About page. Education, past employers and hometowns come from founder interviews and reputable press, and are kept only when a source confirms them (68 of 97 founders have at least one confirmed college or employer). Every startup lists its source URLs, and the data is validated and built by `scripts/build_db.py`.

**Founder emails:** a free pipeline, `scripts/find_emails.py`:
1. Look for the address on the company's own pages.
2. Generate pattern candidates (first@, first.last@, …).
3. MX lookup, which also identifies Google Workspace or Microsoft 365.
4. Catch-all test with a random address.
5. SMTP RCPT probe for each candidate. No mail is sent.
6. Reuse a proven pattern for co-founders.

Accept-all domains are marked risky, not verified. Bounces from the first small real send are the final check. Cost: about ₹300–750 per 1,000 founders with the hybrid (free pipeline plus a paid verifier only for unresolved addresses), against about ₹2,150 for a paid finder alone.
