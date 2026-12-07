// Run with: npm test   (Node's built-in test runner, no extra packages)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { extractProfile } from '../src/lib/extract.js'
import { rankFounders, scoreFounder } from '../src/lib/match.js'
import { buildEmail } from '../src/lib/compose.js'
import { checkFacts } from '../src/lib/llm.js'
import { prepare } from '../src/lib/send.js'

const db = JSON.parse(readFileSync(new URL('../src/data/startups.json', import.meta.url)))
const cv = readFileSync(new URL('../sample/sample_cv.txt', import.meta.url), 'utf8')

const baseProfile = () => ({
  ...extractProfile(cv),
  headline: 'a 2025 computer science graduate who builds ML systems',
  proofPoint: 'I built StockLens, an LLM portfolio explainer with 1,200 users',
  targetRole: 'backend or ML engineering',
  hometown: 'Kolkata', school: 'Delhi Public School, Kolkata',
  sectors: ['AI', 'Fintech'], cities: ['Bengaluru'], stages: [],
})

test('extracts the facts from the sample CV', () => {
  const p = extractProfile(cv)
  assert.equal(p.name, 'Aarav Mehta')
  assert.ok(p.education.includes('IIT Kharagpur'))
  assert.ok(p.companies.includes('Flipkart'))
  assert.ok(p.skills.includes('pytorch') && p.skills.includes('kubernetes'))
  assert.ok(p.interests.includes('chess') && p.interests.includes('robotics'))
  assert.equal(p.email, 'aarav.mehta.demo@example.com')
})

test('same college and hometown rank first, with reasons', () => {
  const rows = rankFounders(baseProfile(), db.startups)
  const top = rows[0]
  assert.equal(top.founder.name, 'Nikunj Bajaj')            // IIT KGP + Kolkata + robotics + AI
  assert.ok(top.reasons.some((r) => r.type === 'university'))
  assert.ok(top.reasons.some((r) => r.type === 'hometown'))
  // one founder per company by default
  const ids = rows.map((r) => r.startup.id)
  assert.equal(new Set(ids).size, ids.length)
})

test('ex-Flipkart connection is detected', () => {
  const s = db.startups.find((x) => x.name === 'PhonePe')
  const r = scoreFounder(baseProfile(), s, s.founders[0])
  assert.ok(r.reasons.some((x) => x.type === 'company' && x.label === 'Ex-Flipkart'))
})

test('email uses only real facts and stays short', () => {
  const rows = rankFounders(baseProfile(), db.startups)
  const e = buildEmail(baseProfile(), rows[0])
  assert.match(e.body, /^Hi Nikunj,/)
  assert.match(e.body, /IIT Kharagpur/)
  assert.ok(e.words < 150, `too long: ${e.words}`)
  assert.ok(e.facts.every((f) => f.source))
  // A founder with no shared background gets a neutral hook, not a made-up one.
  const plain = { startup: db.startups[0], founder: db.startups[0].founders[0], reasons: [] }
  assert.doesNotMatch(buildEmail(baseProfile(), plain).body, /fellow|too|as well/i)
})

test('fact guard rejects invented details', () => {
  const draft = 'Hi Nikunj,\n\nI am a fellow IIT Kharagpur grad. I built StockLens.\n\nThanks,\nAarav'
  assert.equal(checkFacts(draft, 'Hi Nikunj,\n\nAs a fellow IIT Kharagpur grad who built StockLens, I would love to chat.\n\nThanks,\nAarav').ok, true)
  const bad = checkFacts(draft, 'Hi Nikunj,\n\nI am a fellow IIT Kharagpur grad and ex-Google engineer. I built StockLens for 50,000 users.\n\nThanks,\nAarav')
  assert.equal(bad.ok, false)
  assert.ok(bad.added.includes('Google'))
})

test('test mode never addresses the founder', () => {
  const m = prepare({ subject: 'Hi', body: 'x' }, 'nikunj@truefoundry.com', { email: 'me@example.com' }, true)
  assert.equal(m.to, 'me@example.com')
  assert.match(m.subject, /^\[TEST → nikunj@truefoundry.com\]/)
})
