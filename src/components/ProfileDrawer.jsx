import { useEffect, useState } from 'react'
import { Avatar, EmailBadge } from './Chips.jsx'

export default function ProfileDrawer({ row, onClose, queued, onQueue, onDraftNow, status }) {
  const { founder: f, startup: s, reasons } = row
  const [showCands, setShowCands] = useState(false)
  const cofounders = s.founders.filter((x) => x.id !== f.id)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()} aria-label={`${f.name} profile`}>
        <button className="close" onClick={onClose} aria-label="Close">×</button>
        <div className="drawer-head">
          <Avatar name={f.name} size={64} />
          <div>
            <h2>{f.name}</h2>
            <p>{f.role} · <strong>{s.name}</strong></p>
            <p className="muted small">{s.city}{f.hometown ? ` · from ${f.hometown}` : ''}</p>
          </div>
        </div>

        {reasons.length > 0 && (
          <div className="block common">
            <h4>What you have in common</h4>
            <ul>{reasons.map((r) => <li key={r.type + r.label}><span className={`dot d-${r.type}`} />{r.detail}</li>)}</ul>
          </div>
        )}

        <div className="block">
          <h4>About</h4>
          <p>{f.bio}</p>
        </div>

        <div className="two">
          <div className="block">
            <h4>Experience</h4>
            <ul className="timeline">
              <li><strong>{f.role}</strong><span>{s.name} · since {s.founded}</span></li>
              {f.companies.map((c) => <li key={c}><strong>{c}</strong><span>Previously</span></li>)}
            </ul>
          </div>
          <div className="block">
            <h4>Education</h4>
            {f.education.length ? (
              <ul className="timeline">{f.education.map((e) => <li key={e}><strong>{e}</strong></li>)}</ul>
            ) : <p className="muted small">Not confirmed from a public source, so we don't use it.</p>}
            {f.school && <p className="small">School: {f.school}</p>}
            {f.interests.length > 0 && <p className="small">Interests: {f.interests.join(', ')}</p>}
          </div>
        </div>

        <div className="block company">
          <h4>{s.name}</h4>
          <p>{s.what}</p>
          <div className="kv">
            <span>Sector</span><b>{s.sector} · {s.sub_sector}</b>
            <span>Stage</span><b>{s.stage}</b>
            <span>Founded</span><b>{s.founded}</b>
            <span>Website</span><a href={`https://${s.domain}`} target="_blank" rel="noreferrer">{s.domain}</a>
            {cofounders.length > 0 && <><span>Co-founders</span><b>{cofounders.map((c) => c.name).join(', ')}</b></>}
          </div>
        </div>

        <div className="block">
          <h4>Email</h4>
          <div className="email-line"><code>{f.email.address}</code> <EmailBadge status={f.email.status} /></div>
          <button className="link small" onClick={() => setShowCands((v) => !v)}>{showCands ? 'Hide' : 'Show'} other likely addresses</button>
          {showCands && <ul className="cands">{f.email_candidates.map((c) => <li key={c.address}><code>{c.address}</code> <span className="muted">{c.pattern}</span></li>)}</ul>}
        </div>

        <div className="block sources">
          <h4>Sources</h4>
          <ul>{s.sources.map((u) => <li key={u}><a href={u} target="_blank" rel="noreferrer">{u.replace(/^https?:\/\//, '').slice(0, 70)}</a></li>)}</ul>
          <a href={f.linkedin_search} target="_blank" rel="noreferrer" className="small">Find {f.name.split(' ')[0]} on LinkedIn ↗</a>
        </div>

        <div className="drawer-actions">
          {status && <span className={`status-dot s-${status}`}>{status.replace('_', ' ')}</span>}
          <button className="secondary" onClick={onQueue} disabled={queued}>{queued ? 'In your list ✓' : 'Add to list'}</button>
          <button className="primary" onClick={onDraftNow}>Write email →</button>
        </div>
      </aside>
    </div>
  )
}
