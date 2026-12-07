import { useState } from 'react'
import { Avatar } from './Chips.jsx'
import { logStatus } from './Emails.jsx'
import { downloadFile, toCSV } from '../lib/store.js'

export const STAGES = [
  { id: 'drafted', label: 'Drafted' },
  { id: 'sent', label: 'Sent' },
  { id: 'follow_up', label: 'Followed up' },
  { id: 'replied', label: 'Replied' },
  { id: 'meeting', label: 'Call booked' },
  { id: 'closed', label: 'Closed' },
]
const CLOSED_NOTES = ['No reply', 'Not hiring', 'Referred me on', 'Got an interview', 'Bounced']

export default function Tracker({ tracker, setTracker, rowById, onOpen }) {
  const [openId, setOpenId] = useState(null)
  const ids = Object.keys(tracker).filter((id) => rowById[id])
  const today = new Date().toISOString().slice(0, 10)

  const contacted = ids.filter((id) => tracker[id].status !== 'drafted').length
  const replied = ids.filter((id) => ['replied', 'meeting'].includes(tracker[id].status) || tracker[id].history.some((h) => h.status === 'replied')).length
  const meetings = ids.filter((id) => tracker[id].history.some((h) => h.status === 'meeting')).length
  const due = ids.filter((id) => ['sent', 'follow_up'].includes(tracker[id].status) && tracker[id].followUpOn && tracker[id].followUpOn <= today)

  const exportCSV = () => {
    const rows = ids.map((id) => {
      const t = tracker[id], r = rowById[id]
      return [r.founder.name, r.startup.name, r.founder.email.address, t.status, t.followUpOn || '', t.notes || '', t.history.map((h) => `${h.at.slice(0, 10)} ${h.status}${h.note ? ' (' + h.note + ')' : ''}`).join(' | ')]
    })
    downloadFile('outreach.csv', toCSV([['founder', 'startup', 'email', 'status', 'follow_up_on', 'notes', 'history'], ...rows]), 'text/csv')
  }

  if (!ids.length) {
    return (
      <section className="empty-state">
        <h1>Nothing to track yet</h1>
        <p className="muted">When you draft or send an email it shows up here, with follow-up reminders.</p>
      </section>
    )
  }

  const t = openId && tracker[openId]
  const r = openId && rowById[openId]

  return (
    <section>
      <div className="section-head">
        <div>
          <h1>Track outreach</h1>
          <p className="muted">Who you contacted and what happened next. Move a card when something changes.</p>
        </div>
        <button className="ghost" onClick={exportCSV}>Export CSV</button>
      </div>

      <div className="stats">
        <div className="stat"><b>{contacted}</b><span>contacted</span></div>
        <div className="stat"><b>{replied}</b><span>replies</span></div>
        <div className="stat"><b>{contacted ? Math.round((replied / contacted) * 100) : 0}%</b><span>reply rate</span></div>
        <div className="stat"><b>{meetings}</b><span>calls booked</span></div>
        <div className={`stat ${due.length ? 'alert' : ''}`}><b>{due.length}</b><span>follow-ups due</span></div>
      </div>

      <div className="board">
        {STAGES.map((s) => {
          const col = ids.filter((id) => tracker[id].status === s.id)
          return (
            <div className="column" key={s.id}>
              <div className="col-head">{s.label}<span>{col.length}</span></div>
              {col.map((id) => {
                const row = rowById[id], tt = tracker[id]
                const isDue = due.includes(id)
                return (
                  <button key={id} className={`kcard ${isDue ? 'due' : ''}`} onClick={() => setOpenId(id)}>
                    <div className="row gap"><Avatar name={row.founder.name} size={26} /><b>{row.founder.name}</b></div>
                    <small>{row.startup.name}</small>
                    {isDue && <small className="due-tag">Follow up today</small>}
                    {!isDue && tt.followUpOn && ['sent', 'follow_up'].includes(tt.status) && <small className="muted">Follow up {tt.followUpOn}</small>}
                    {tt.status === 'closed' && tt.history.at(-1)?.note && <small className="muted">{tt.history.at(-1).note}</small>}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      {t && r && (
        <div className="drawer-backdrop" onClick={() => setOpenId(null)}>
          <aside className="drawer narrow" onClick={(e) => e.stopPropagation()}>
            <button className="close" onClick={() => setOpenId(null)}>×</button>
            <div className="drawer-head">
              <Avatar name={r.founder.name} size={52} />
              <div><h2>{r.founder.name}</h2><p>{r.founder.role} · {r.startup.name}</p><button className="link small" onClick={() => { setOpenId(null); onOpen(openId) }}>View profile</button></div>
            </div>
            <div className="block">
              <h4>Move to</h4>
              <div className="chips">
                {STAGES.filter((s) => s.id !== 'closed').map((s) => (
                  <button key={s.id} className={`chip pick ${t.status === s.id ? 'on' : ''}`} onClick={() => logStatus(setTracker, openId, s.id)}>{s.label}</button>
                ))}
              </div>
              <h4>Close with outcome</h4>
              <div className="chips">
                {CLOSED_NOTES.map((n) => <button key={n} className="chip pick" onClick={() => logStatus(setTracker, openId, 'closed', n)}>{n}</button>)}
              </div>
            </div>
            <div className="block">
              <h4>Follow up on</h4>
              <input type="date" value={t.followUpOn || ''} onChange={(e) => setTracker((all) => ({ ...all, [openId]: { ...all[openId], followUpOn: e.target.value } }))} />
            </div>
            <div className="block">
              <h4>Notes</h4>
              <textarea rows={4} value={t.notes || ''} placeholder="What they said, who they referred you to…"
                onChange={(e) => setTracker((all) => ({ ...all, [openId]: { ...all[openId], notes: e.target.value } }))} />
            </div>
            <div className="block">
              <h4>History</h4>
              <ul className="history">{[...t.history].reverse().map((h, i) => (
                <li key={i}><b>{STAGES.find((s) => s.id === h.status)?.label || h.status}</b> <span className="muted">{new Date(h.at).toLocaleString()}</span>{h.note && <div className="small">{h.note}</div>}</li>
              ))}</ul>
            </div>
          </aside>
        </div>
      )}
    </section>
  )
}
