// Writes a short cold email from facts only.
// Each sentence is built from a reason the matcher found or from something
// the user typed. Nothing is invented, and the "facts used" list shows the
// source of every claim so the user can check it before sending.

const first = (name) => (name || '').split(' ')[0]

const HOOKS = {
  university: (r) => `I'm a fellow ${r.label} grad, which is partly why your path caught my eye.`,
  highSchool: (r) => `I went to ${r.label} too, so I had to write.`,
  company: (r) => `We overlap on one thing already: I've also worked at ${r.label.replace(/^Ex-/, '')}.`,
  hometown: (r) => `I'm from ${r.label} as well, so I followed your journey with some home pride.`,
  homeState: (r) => `I grew up in ${r.label} too.`,
  family: (r) => `As a fellow ${r.label.replace('Fellow ', '')} alum, I've followed your journey for a while.`,
  interest: (r) => `I noticed you're into ${r.label}; so am I.`,
}

// A second, shorter line when there is more than one real connection.
const EXTRA = {
  university: (r) => `We also share ${r.label}.`,
  highSchool: (r) => `We also went to the same school, ${r.label}.`,
  company: (r) => `We've both spent time at ${r.label.replace(/^Ex-/, '')} too.`,
  hometown: (r) => `I'm from ${r.label} too.`,
  homeState: (r) => `I also grew up in ${r.label}.`,
  family: () => '',
  interest: (r) => `And I'm into ${r.label} as well.`,
}

const SUBJECTS = {
  university: (r, s) => `Fellow ${r.label} alum, interested in ${s.name}`,
  highSchool: (r, s) => `${r.label} alum, curious about ${s.name}`,
  company: (r, s) => `${r.label} → keen on ${s.name}`,
  hometown: (r, s) => `From ${r.label}, interested in ${s.name}`,
  homeState: (r, s) => `Quick note about ${s.name}`,
  family: (r, s) => `${r.label.replace('Fellow ', '')} alum, interested in ${s.name}`,
  interest: (r, s) => `Quick note about ${s.name}`,
}

export function buildEmail(profile, row, { tone = 'concise', variant = 0 } = {}) {
  const { startup: s, founder: f, reasons } = row
  const facts = []
  const use = (text, source) => { facts.push({ text, source }); return text }

  const personal = reasons.filter((r) => HOOKS[r.type])
  const top = personal[variant % Math.max(personal.length, 1)]

  const greet = `Hi ${first(f.name)},`

  // 1. Hook: the strongest real connection, or the company itself if there is none.
  let hook
  if (top) {
    hook = use(HOOKS[top.type](top), `Match: ${top.detail}`)
    const second = personal.find((r) => r !== top && r.type !== top.type && EXTRA[r.type](r))
    if (second) hook += ' ' + use(EXTRA[second.type](second), `Match: ${second.detail}`)
  } else hook = use(`I've been following ${s.name} and wanted to reach out directly.`, `Company: ${s.name}`)

  // 2. Why this company, from the company record.
  const pitch = (s.pitch || `is building ${lowerFirst(s.what.replace(/\.$/, ''))}`)
  const whyLine = use(
    tone === 'warm'
      ? `I've loved watching how ${s.name} ${pitch}, and it's exactly the kind of problem I want to spend the next few years on.`
      : `I've been following how ${s.name} ${pitch}, and I'd love to be part of it.`,
    `Database: ${s.name} ${pitch}`,
  )

  // 3. About me: headline + proof point + relevant skills, all typed or confirmed by the user.
  const skillReason = reasons.find((r) => r.type === 'skills')
  const meParts = []
  if (profile.headline) meParts.push(use(`I'm ${lowerFirst(profile.headline.replace(/\.$/, ''))}.`, 'You: headline'))
  if (profile.proofPoint) meParts.push(use(`Recently, ${lowerFirst(profile.proofPoint.replace(/\.$/, ''))}.`, 'You: proof point'))
  if (skillReason && meParts.length < 2) {
    const skills = skillReason.label.replace('Skills fit: ', '')
    meParts.push(use(`I work mostly with ${skills}.`, 'You: skills from your CV'))
  }

  // 4. Ask: small and specific.
  const role = profile.targetRole ? ` about ${profile.targetRole} roles` : ''
  const ask = tone === 'warm'
    ? `Would you be open to a 15-minute chat${role}? If you're not the right person, a pointer to whoever is would mean a lot.`
    : `Would you be open to a 15-minute call${role}, or could you point me to the right person on your team?`

  const sig = [profile.name, ...(profile.links || []).slice(0, 2)].filter(Boolean).join('\n')

  const body = [greet, '', `${hook} ${whyLine}`, '', meParts.join(' '), '', ask, '', 'Thanks,', sig]
    .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')

  const subject = top ? SUBJECTS[top.type](top, s) : `Interested in ${s.name}`
  return { subject, body, facts, words: countWords(body) }
}

// Lower-case the first letter so a phrase can sit mid-sentence, unless it's a proper noun.
const KEEP_CAPS = /^(I|India|Indian|Ola|UPI|AI|API|US|SaaS|Hindi)\b/
const lowerFirst = (t) => (t && /^[A-Z][a-z]/.test(t) && !KEEP_CAPS.test(t) ? t[0].toLowerCase() + t.slice(1) : t)
export const countWords = (t) => (t.trim().match(/\S+/g) || []).length
