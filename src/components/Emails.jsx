import { useEffect, useMemo, useState } from 'react'
import { buildEmail, countWords } from '../lib/compose.js'
import { prepare, gmailUrl, outlookUrl, mailtoUrl } from '../lib/send.js'
import { polishWithWebLLM, polishWithOllama, checkFacts, hasWebGPU } from '../lib/llm.js'
import { downloadFile, toCSV } from '../lib/store.js'
import { Avatar, EmailBadge, ReasonChip } from './Chips.jsx'

const addDays = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10)

export function logStatus(setTracker, id, status, note = '') {
  setTracker((t) => {
    const cur = t[id] || { status: 'drafted', history: [], notes: '' }
    const entry = { at: new Date().toISOString(), status, note }
    const next = { ...cur, status, history: [...cur.history, entry] }
    if (status === 'sent') next.followUpOn = addDays(4)
    if (status === 'follow_up') next.followUpOn = addDays(5)
    return { ...t, [id]: next }
  })
}

export default function Emails({ profile, selected, setSelected, rowById, drafts, setDrafts, tracker, setTracker, testMode, onBack, onTrack }) {
  const queue = useMemo(() => selected.filter((id) => rowById[id]), [selected, rowById])
  const [current, setCurrent] = useState(queue[0])
  const [ai, setAi] = useState({ busy: false, msg: '' })
  const [undo, setUndo] = useState(null)

  // Draft anything in the queue that doesn't have a draft yet.
  useEffect(() => {
    const missing = queue.filter((id) => !drafts[id])
    if (!missing.length) return
    setDrafts((d) => {
      const next = { ...d }
      for (const id of missing) next[id] = { ...buildEmail(profile, rowById[id]), tone: 'concise', variant: 0, approved: false }
      return next
    })
    setTracker((t) => {
      const next = { ...t }
      for (const id of missing) if (!next[id]) next[id] = { status: 'drafted', history: [{ at: new Date().toISOString(), status: 'drafted', note: '' }], notes: '' }
      return next
    })
  }, [queue.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (!queue.includes(current)) setCurrent(queue[0]) }, [queue, current])

  if (!queue.length) {
    return (
      <section className="empty-state">
        <h1>No one selected yet</h1>
        <p className="muted">Pick founders on the people list, then come back to review their emails.</p>
        <button className="primary" onClick={onBack}>← Find people</button>
      </section>
    )
  }

  const row = rowById[current]
  const d = drafts[current]
  const f = row?.founder
  const update = (patch) => setDrafts((all) => ({ ...all, [current]: { ...all[current], ...patch } }))
  const regenerate = (patch = {}) => {
    const tone = patch.tone ?? d.tone
    const variant = patch.variant ?? d.variant
    update({ ...buildEmail(profile, row, { tone, variant }), tone, variant, approved: false })
    setUndo(null)
  }

  const polish = async () => {
    setAi({ busy: true, msg: 'Starting model…' })
    try {
      let out
      if (hasWebGPU()) out = await polishWithWebLLM(d.body, (m) => setAi({ busy: true, msg: m }))
      else out = await polishWithOllama(d.body)
      const check = checkFacts(d.body, out)
      if (!check.ok) {
        setAi({ busy: false, msg: check.added.length ? `Kept your draft: the model added things that aren't in your facts (${check.added.join(', ')}).` : 'Kept your draft: the rewrite was too long or empty.' })
        return
      }
      setUndo(d.body)
      update({ body: out, approved: false })
      setAi({ busy: false, msg: 'Polished on your device. Check it reads like you.' })
    } catch (e) {
      setAi({ busy: false, msg: `AI polish unavailable: ${e.message}. Your template draft is fine to send as is.` })
    }
  }

  const msg = d ? prepare(d, f.email.address, profile, testMode) : null
  const sendVia = (urlFn) => {
    if (testMode && !profile.email) { alert('Add your own email on the Background step so test emails have somewhere to go.'); return }
    if (!d.approved) update({ approved: true })
    window.open(urlFn(msg), '_blank', 'noopener')
    setTimeout(() => {
      if (confirm(testMode ? 'Did you send the test email to yourself? It will be logged as sent (test).' : `Did you send it to ${f.name}?`)) {
        logStatus(setTracker, current, 'sent', testMode ? 'Test send to self' : `Sent to ${f.email.address}`)
        const next = queue[queue.indexOf(current) + 1]
        if (next) setCurrent(next)
      }
    }, 600)
  }

  const exportApproved = () => {
    const rows = queue.filter((id) => drafts[id]?.approved).map((id) => {
      const m = prepare(drafts[id], rowById[id].founder.email.address, profile, testMode)
      return [rowById[id].founder.name, rowById[id].startup.name, m.to, m.subject, m.body]
    })
    downloadFile('approved_emails.csv', toCSV([['founder', 'startup', 'to', 'subject', 'body'], ...rows]), 'text/csv')
  }

  const approvedCount = queue.filter((id) => drafts[id]?.approved).length
  const sentCount = queue.filter((id) => tracker[id]?.status && tracker[id].status !== 'drafted').length

  return (
    <section>
      <div className="section-head">
        <div>
          <h1>Review and send</h1>
          <p className="muted">{queue.length} drafts · {approvedCount} approved · {sentCount} sent. Every email opens in your own mail app; you press send.</p>
        </div>
        <div className="row gap">
          <button className="ghost" onClick={exportApproved} disabled={!approvedCount}>Export approved CSV</button>
          <button className="secondary" onClick={onTrack}>Go to tracker →</button>
        </div>
      </div>

      {testMode
        ? <div className="banner test">Test mode is on: emails are addressed to <b>{profile.email || 'your email (add it on step 1)'}</b>, not the founder. The subject shows who it would have gone to.</div>
        : <div className="banner live">Test mode is off: emails are addressed to real founders. Send only what you'd be happy to receive.</div>}

      <div className="email-grid">
        <aside className="queue">
          {queue.map((id) => {
            const r = rowById[id], st = tracker[id]?.status
            return (
              <button key={id} className={`q-item ${id === current ? 'active' : ''}`} onClick={() => { setCurrent(id); setUndo(null); setAi({ busy: false, msg: '' }) }}>
                <Avatar name={r.founder.name} size={30} />
                <span className="q-text"><b>{r.founder.name}</b><small>{r.startup.name}</small></span>
                <span className={`q-state ${st === 'sent' ? 'sent' : drafts[id]?.approved ? 'ok' : ''}`}>{st && st !== 'drafted' ? st.replace('_', ' ') : drafts[id]?.approved ? 'approved' : 'draft'}</span>
              </button>
            )
          })}
        </aside>

        {d && (
          <div className="editor card">
            <div className="to-line">
              <span className="muted">To</span>
              <code>{msg.to || '—'}</code>
              {testMode ? <span className="badge warn">test → you</span> : <EmailBadge status={f.email.status} />}
              {!testMode && f.email.status !== 'valid' && <span className="small err">Unverified address: expect some bounces.</span>}
            </div>
            <label className="subj">Subject<input value={d.subject} onChange={(e) => update({ subject: e.target.value, approved: false })} /></label>
            <textarea className="body" value={d.body} rows={16} onChange={(e) => update({ body: e.target.value, approved: false })} />
            <div className="editor-meta">
              <span className={countWords(d.body) > 140 ? 'err' : 'muted'}>{countWords(d.body)} words {countWords(d.body) > 140 ? '(shorter gets more replies)' : ''}</span>
              <div className="row gap">
                <select value={d.tone} onChange={(e) => regenerate({ tone: e.target.value })} aria-label="Tone">
                  <option value="concise">Concise</option><option value="warm">Warm</option>
                </select>
                <button className="ghost small" onClick={() => regenerate({ variant: (d.variant || 0) + 1 })} title="Lead with a different shared fact">↻ Another angle</button>
                <button className="ghost small" onClick={polish} disabled={ai.busy} title="Rephrase with an open-source model running on your machine. Facts are checked afterwards.">
                  {ai.busy ? 'Polishing…' : '✦ Polish with on-device AI'}
                </button>
                {undo && <button className="link small" onClick={() => { update({ body: undo }); setUndo(null) }}>Undo polish</button>}
              </div>
            </div>
            {ai.msg && <p className="ai-msg small">{ai.msg}</p>}

            <div className="send-row">
              <label className="check"><input type="checkbox" checked={!!d.approved} onChange={(e) => update({ approved: e.target.checked })} /> I've read this and it's true</label>
              <div className="row gap">
                <button className="primary" disabled={!d.approved} onClick={() => sendVia(gmailUrl)}>Open in Gmail</button>
                <button className="secondary" disabled={!d.approved} onClick={() => sendVia(outlookUrl)}>Outlook</button>
                <button className="secondary" disabled={!d.approved} onClick={() => sendVia(mailtoUrl)}>Mail app</button>
                <button className="ghost small" onClick={() => navigator.clipboard?.writeText(`Subject: ${msg.subject}\n\n${d.body}`)}>Copy</button>
                <button className="ghost small" onClick={() => setSelected((s) => s.filter((x) => x !== current))}>Remove</button>
              </div>
            </div>
          </div>
        )}

        {d && (
          <aside className="facts card">
            <h4>Why {f.name.split(' ')[0]}</h4>
            <div className="reasons">{row.reasons.map((r) => <ReasonChip key={r.type + r.label} r={r} />)}</div>
            <h4>Facts used in this email</h4>
            <ul>{(d.facts || []).map((x, i) => <li key={i}><span>{x.text}</span><small>{x.source}</small></li>)}</ul>
            <p className="muted small">The template only writes sentences backed by these facts. If you edit by hand, keep it true.</p>
          </aside>
        )}
      </div>
    </section>
  )
}
