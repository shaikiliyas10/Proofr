// Ranks founders by what they share with the user.
// Every point of score comes with a human-readable reason, so the ranking is
// explainable ("why is this person #3?") and the email can only use reasons
// that actually exist.
import { INSTITUTIONS, SKILLS, CITY_STATE } from './dictionaries.js'

export const WEIGHTS = {
  university: 40,     // same college: the strongest warm-intro signal
  highSchool: 35,
  company: 35,        // worked at the same company
  hometown: 20,
  homeState: 10,
  family: 8,          // fellow IITian / BITSian, different campus
  interest: 10,       // per shared interest, capped at 2
  sector: 15,         // user said they want this sector
  skillTag: 4,        // per overlapping skill->tag, capped at 3
  city: 6,            // user wants to work in this city
  stage: 4,
}

const norm = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const familyOf = (name) => INSTITUTIONS.find((i) => i.name === name)?.family || ''
const stateOf = (place) => CITY_STATE[norm(place)] || ''

export function scoreFounder(profile, startup, founder) {
  const reasons = []
  const add = (type, label, weight, detail) => reasons.push({ type, label, weight, detail })

  // Education
  const sameUni = founder.education.filter((e) => profile.education.includes(e))
  sameUni.forEach((u) => add('university', u, WEIGHTS.university, `You both studied at ${u}.`))
  if (!sameUni.length) {
    const fams = new Set(profile.education.map(familyOf).filter(Boolean))
    const shared = founder.education.find((e) => fams.has(familyOf(e)))
    if (shared) add('family', `Fellow ${familyOf(shared)}`, WEIGHTS.family, `They went to ${shared}; you're also from an ${familyOf(shared)}.`)
  }

  // School (high school) and hometown
  if (profile.school && founder.school && norm(profile.school) === norm(founder.school)) {
    add('highSchool', founder.school, WEIGHTS.highSchool, `You both went to ${founder.school}.`)
  }
  if (profile.hometown && founder.hometown) {
    if (norm(profile.hometown) === norm(founder.hometown)) {
      add('hometown', founder.hometown, WEIGHTS.hometown, `You're both from ${founder.hometown}.`)
    } else {
      const a = stateOf(profile.hometown), b = stateOf(founder.hometown) || founder.hometown
      if (a && a === b) add('homeState', a, WEIGHTS.homeState, `You both have roots in ${a}.`)
    }
  }

  // Past companies
  const userCos = profile.companies.map(norm)
  founder.companies.filter((c) => userCos.includes(norm(c)))
    .forEach((c) => add('company', `Ex-${c}`, WEIGHTS.company, `You've both worked at ${c}.`))

  // Interests
  const userInts = profile.interests.map(norm)
  founder.interests.filter((i) => userInts.includes(norm(i))).slice(0, 2)
    .forEach((i) => add('interest', i, WEIGHTS.interest, `You're both into ${i}.`))

  // Company-level fit
  if (profile.sectors.includes(startup.sector)) add('sector', startup.sector, WEIGHTS.sector, `You want to work in ${startup.sector}.`)
  const userTags = new Set(profile.skills.flatMap((s) => SKILLS[s] || []))
  const tagHits = startup.tags.filter((t) => userTags.has(t)).slice(0, 3)
  if (tagHits.length) {
    const skills = profile.skills.filter((s) => (SKILLS[s] || []).some((t) => tagHits.includes(t))).slice(0, 3)
    add('skills', `Skills fit: ${skills.join(', ')}`, tagHits.length * WEIGHTS.skillTag, `Your ${skills.join(', ')} map to what ${startup.name} builds (${tagHits.join(', ')}).`)
  }
  if (profile.cities.includes(startup.city)) add('city', startup.city, WEIGHTS.city, `${startup.name} is in ${startup.city}, where you want to work.`)
  if (profile.stages.includes(startup.stage)) add('stage', startup.stage, WEIGHTS.stage, `${startup.name} is at the stage you prefer.`)

  reasons.sort((a, b) => b.weight - a.weight)
  const score = reasons.reduce((s, r) => s + r.weight, 0)
  const personal = reasons.some((r) => ['university', 'highSchool', 'company', 'hometown', 'homeState', 'family', 'interest'].includes(r.type))
  return { score, reasons, personal }
}

// All founders, ranked. `onePerCompany` keeps only the best-connected founder
// at each startup so the user doesn't cold-email three co-founders at once.
export function rankFounders(profile, startups, { onePerCompany = true } = {}) {
  const rows = []
  for (const s of startups) {
    const scored = s.founders.map((f) => ({ startup: s, founder: f, ...scoreFounder(profile, s, f) }))
    // Tie-break: prefer someone we know more about (better personalisation), then the CEO.
    scored.sort((a, b) => b.score - a.score || facts(b.founder) - facts(a.founder) || /ceo/i.test(b.founder.role) - /ceo/i.test(a.founder.role))
    rows.push(...(onePerCompany ? scored.slice(0, 1) : scored))
  }
  rows.sort((a, b) => b.score - a.score || Number(b.personal) - Number(a.personal) || facts(b.founder) - facts(a.founder))
  return rows.map((r, i) => ({ ...r, rank: i + 1 }))
}

const facts = (f) => f.education.length + f.companies.length + (f.hometown ? 1 : 0) + f.interests.length
