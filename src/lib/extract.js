// Turns CV text into the facts the rest of the tool uses.
// Rule-based on purpose: it's instant, free, runs in the browser, and every
// fact it finds can be traced to a word in the CV. The user then reviews and
// edits the result on the "What we read" panel, so a miss costs one click.
import { INSTITUTIONS, COMPANIES, SKILLS, INTERESTS } from './dictionaries.js'

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Word-boundary match that also works for tokens like "c++" or "node.js".
const has = (haystack, needle) => new RegExp(`(^|[^a-z0-9])${esc(needle)}(?=$|[^a-z0-9])`, 'i').test(haystack)

const SECTION_HEADS = {
  education: /^(education|academics|academic background|qualifications)\b/i,
  experience: /^(experience|work experience|professional experience|employment|internships?)\b/i,
  skills: /^(skills|technical skills|technologies|tools)\b/i,
  interests: /^(interests|hobbies|activities|extra[- ]?curricular|achievements & activities|positions of responsibility)\b/i,
  projects: /^(projects|personal projects)\b/i,
}

export function splitSections(text) {
  const out = { header: [] }
  let current = 'header'
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    const head = Object.entries(SECTION_HEADS).find(([, re]) => re.test(line) && line.length < 40)
    if (head) { current = head[0]; out[current] = out[current] || []; continue }
    ;(out[current] = out[current] || []).push(line)
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.join('\n')]))
}

export function findInstitutions(text) {
  return INSTITUTIONS.filter((i) => i.aliases.some((a) => has(text, a)) || has(text, i.name)).map((i) => i.name)
}

export function findCompanies(text) {
  const found = []
  for (const [name, aliases] of COMPANIES) {
    if (aliases.some((a) => has(text, a))) found.push(name)
  }
  // Microsoft Research also matches "Microsoft"; keep both only if both appear separately.
  return [...new Set(found)]
}

// Unknown employers: "Software Engineer Intern at Acme Labs" / "Acme Labs | SDE Intern"
const ROLE_WORDS = '(intern|engineer|developer|analyst|associate|manager|consultant|scientist|designer|founder|lead|sde|researcher|trainee)'
export function findOtherCompanies(experienceText, known) {
  const out = new Set()
  const atRe = new RegExp(`${ROLE_WORDS}[^\\n]{0,40}?\\s(?:at|@)\\s+([A-Z][\\w&.'-]*(?:\\s+[A-Z][\\w&.'-]*){0,3})`, 'g')
  let m
  while ((m = atRe.exec(experienceText))) out.add(m[2].trim())
  const barRe = new RegExp(`^([A-Z][\\w&.'-]*(?:\\s+[A-Z][\\w&.'-]*){0,3})\\s*[|,–-]\\s*[^\\n]*${ROLE_WORDS}`, 'gim')
  while ((m = barRe.exec(experienceText))) out.add(m[1].trim())
  const knownLower = known.map((k) => k.toLowerCase())
  return [...out].filter((c) => c.length > 1 && !knownLower.includes(c.toLowerCase()) && !/^(the|and|in|on)$/i.test(c))
}

export function findSkills(text) {
  return Object.keys(SKILLS).filter((s) => has(text, s))
}

export function findInterests(text) {
  return INTERESTS.filter((i) => has(text, i))
}

export function guessName(headerText) {
  const lines = headerText.split('\n').map((l) => l.trim()).filter(Boolean)
  for (const l of lines.slice(0, 4)) {
    if (/^[A-Za-z][A-Za-z.'-]+(\s+[A-Za-z][A-Za-z.'-]+){1,3}$/.test(l) && !/@|resume|curriculum/i.test(l)) {
      return l.split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join(' ')
    }
  }
  return ''
}

export function extractProfile(text) {
  const sections = splitSections(text)
  const all = text
  const education = findInstitutions(sections.education || all)
  const companies = findCompanies(sections.experience || all)
  const other = findOtherCompanies(sections.experience || '', companies)
  const skills = findSkills(all)
  const interests = findInterests(sections.interests || '')
  const email = (all.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [''])[0]
  const linkedin = (all.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[\w-]+/i) || [''])[0]
  const github = (all.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[\w-]+/i) || [''])[0]
  return {
    name: guessName(sections.header || all),
    email,
    links: [linkedin, github].filter(Boolean),
    education,
    companies: [...companies, ...other],
    skills,
    interests,
  }
}

// PDF -> text in the browser with pdf.js (loaded only when a PDF is dropped).
export async function pdfToText(file) {
  const pdfjs = await import('pdfjs-dist')
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise
  const lines = []
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p)
    const content = await page.getTextContent()
    // Rebuild lines from y-positions so section headings survive.
    let lastY = null, line = ''
    for (const item of content.items) {
      const y = Math.round(item.transform[5])
      if (lastY !== null && Math.abs(y - lastY) > 2) { lines.push(line); line = '' }
      line += (line && !line.endsWith(' ') ? ' ' : '') + item.str
      lastY = y
    }
    if (line) lines.push(line)
  }
  return lines.join('\n')
}
