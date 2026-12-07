import { useState } from 'react'

// Editable list of chips: the user can fix anything the CV reader got wrong.
export function ChipList({ label, values, onChange, suggestions = [], placeholder = 'Add…', hint }) {
  const [draft, setDraft] = useState('')
  const listId = `dl-${label.replace(/\W/g, '')}`
  const add = (v) => {
    const t = v.trim()
    if (t && !values.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...values, t])
    setDraft('')
  }
  return (
    <div className="chiplist">
      <div className="chiplist-head">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
      </div>
      <div className="chips">
        {values.map((v) => (
          <span className="chip" key={v}>
            {v}
            <button aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>×</button>
          </span>
        ))}
        <input
          className="chip-input" list={listId} value={draft} placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(draft) } }}
          onBlur={() => draft && add(draft)}
        />
        <datalist id={listId}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
    </div>
  )
}

// Toggle chips for picking from a fixed set (sectors, cities, stages).
export function PickChips({ options, values, onChange }) {
  return (
    <div className="chips">
      {options.map((o) => {
        const on = values.includes(o)
        return (
          <button key={o} type="button" className={`chip pick ${on ? 'on' : ''}`} aria-pressed={on}
            onClick={() => onChange(on ? values.filter((x) => x !== o) : [...values, o])}>
            {o}
          </button>
        )
      })}
    </div>
  )
}

const REASON_CLASS = {
  university: 'r-strong', highSchool: 'r-strong', company: 'r-strong', hometown: 'r-mid', homeState: 'r-mid',
  family: 'r-mid', interest: 'r-mid', sector: 'r-fit', skills: 'r-fit', city: 'r-soft', stage: 'r-soft',
}

export function ReasonChip({ r }) {
  return <span className={`reason ${REASON_CLASS[r.type] || ''}`} title={r.detail}>{r.label}</span>
}

export function Avatar({ name, size = 36 }) {
  const initials = name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  let h = 0
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${h} 35% 88%)`, color: `hsl(${h} 45% 28%)` }}>
      {initials}
    </span>
  )
}

export const EMAIL_STATUS = {
  valid: { label: 'Verified', cls: 'ok', tip: 'Mail server confirmed this mailbox exists, or it is listed publicly.' },
  accept_all: { label: 'Accept-all domain', cls: 'warn', tip: 'The domain accepts every address, so this cannot be confirmed. Best pattern guess.' },
  unknown: { label: 'Not checked', cls: 'warn', tip: 'Domain receives mail, but the mailbox has not been probed.' },
  unverified: { label: 'Pattern guess', cls: 'warn', tip: 'Most common pattern for this domain. Run scripts/find_emails.py to verify.' },
  invalid: { label: 'Not found', cls: 'bad', tip: 'No candidate address was accepted by the mail server.' },
}

export function EmailBadge({ status }) {
  const s = EMAIL_STATUS[status] || EMAIL_STATUS.unverified
  return <span className={`badge ${s.cls}`} title={s.tip}>{s.label}</span>
}
