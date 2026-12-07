// Sending without a backend or API key: the email opens, pre-filled, in the
// user's own Gmail / Outlook / mail app, and they press Send themselves.
// That keeps a human in the loop for every email, sends from their real
// address (better deliverability than any tool domain) and costs nothing.
//
// Test mode (on by default) swaps the recipient for the user's own address
// and tags the subject, so nobody real gets an email while testing.

export function resolveRecipient(founderEmail, profile, testMode) {
  if (testMode) return profile.email || ''
  return founderEmail
}

export function prepare(draft, founderEmail, profile, testMode) {
  const to = resolveRecipient(founderEmail, profile, testMode)
  const subject = testMode ? `[TEST → ${founderEmail}] ${draft.subject}` : draft.subject
  return { to, subject, body: draft.body }
}

export const gmailUrl = ({ to, subject, body }) =>
  `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

export const outlookUrl = ({ to, subject, body }) =>
  `https://outlook.office.com/mail/deeplink/compose?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`

export const mailtoUrl = ({ to, subject, body }) =>
  `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
