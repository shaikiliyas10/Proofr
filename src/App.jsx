import { useEffect, useMemo, useState } from 'react'
import db from './data/startups.json'
import { useStored, resetAll } from './lib/store.js'
import { rankFounders } from './lib/match.js'
import Background from './components/Background.jsx'
import People from './components/People.jsx'
import ProfileDrawer from './components/ProfileDrawer.jsx'
import Emails from './components/Emails.jsx'
import Tracker from './components/Tracker.jsx'

export const EMPTY_PROFILE = {
  name: '', email: '', headline: '', targetRole: '', proofPoint: '',
  hometown: '', school: '', links: [],
  education: [], companies: [], skills: [], interests: [],
  sectors: [], cities: [], stages: [],
}

const STEPS = [
  { id: 'background', label: 'Your background', n: 1 },
  { id: 'people', label: 'Find people', n: 2 },
  { id: 'emails', label: 'Review & send', n: 3 },
  { id: 'tracker', label: 'Track outreach', n: 4 },
]

export default function App() {
  const [step, setStep] = useStored('step', 'background')
  const [profile, setProfile] = useStored('profile', EMPTY_PROFILE)
  const [onePerCompany, setOnePerCompany] = useStored('onePerCompany', true)
  const [selected, setSelected] = useStored('selected', [])      // founder ids queued for drafting
  const [drafts, setDrafts] = useStored('drafts', {})            // founderId -> {subject, body, facts, approved}
  const [tracker, setTracker] = useStored('tracker', {})         // founderId -> {status, history, notes, followUpOn}
  const [testMode, setTestMode] = useStored('testMode', true)
  const [openFounder, setOpenFounder] = useState(null)
  useEffect(() => { window.scrollTo(0, 0) }, [step])

  const ready = profile.education.length + profile.companies.length + profile.skills.length > 0
  const rows = useMemo(() => (ready ? rankFounders(profile, db.startups, { onePerCompany }) : []), [profile, onePerCompany, ready])
  const allRows = useMemo(() => (ready ? rankFounders(profile, db.startups, { onePerCompany: false }) : []), [profile, ready])
  const rowById = useMemo(() => Object.fromEntries(allRows.map((r) => [r.founder.id, r])), [allRows])

  const counts = {
    people: rows.length,
    emails: selected.length,
    tracker: Object.values(tracker).filter((t) => t.status !== 'drafted').length,
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden><i /><i /></span>
          <span>CommonGround</span>
          <small>Indian startups edition</small>
        </div>
        <nav className="steps" aria-label="Steps">
          {STEPS.map((s) => {
            const disabled = s.id !== 'background' && !ready
            return (
              <button key={s.id} className={`step ${step === s.id ? 'active' : ''}`} disabled={disabled} onClick={() => setStep(s.id)}>
                <span className="n">{s.n}</span>{s.label}
                {counts[s.id] ? <span className="count">{counts[s.id]}</span> : null}
              </button>
            )
          })}
        </nav>
        <div className="top-actions">
          <label className={`testmode ${testMode ? 'on' : 'off'}`} title="When on, every email goes to your own address instead of the founder.">
            <input type="checkbox" checked={testMode} onChange={(e) => {
              if (!e.target.checked && !confirm('Turn off test mode? Emails will open addressed to the real founder. Only do this when you mean to send for real.')) return
              setTestMode(e.target.checked)
            }} />
            Test mode {testMode ? 'on' : 'off'}
          </label>
          <button className="ghost small" onClick={() => { if (confirm('Clear your profile, drafts and tracker from this browser?')) { resetAll(); location.reload() } }}>Reset</button>
        </div>
      </header>

      <main className="content">
        {step === 'background' && (
          <Background profile={profile} setProfile={setProfile} onDone={() => setStep('people')} />
        )}
        {step === 'people' && (
          <People
            rows={rows} total={allRows.length} onePerCompany={onePerCompany} setOnePerCompany={setOnePerCompany}
            selected={selected} setSelected={setSelected} tracker={tracker}
            onOpen={(r) => setOpenFounder(r.founder.id)}
            onDraft={() => setStep('emails')}
          />
        )}
        {step === 'emails' && (
          <Emails
            profile={profile} selected={selected} setSelected={setSelected} rowById={rowById}
            drafts={drafts} setDrafts={setDrafts} tracker={tracker} setTracker={setTracker}
            testMode={testMode} onBack={() => setStep('people')} onTrack={() => setStep('tracker')}
          />
        )}
        {step === 'tracker' && (
          <Tracker tracker={tracker} setTracker={setTracker} rowById={rowById} onOpen={(id) => setOpenFounder(id)} />
        )}
      </main>

      {openFounder && rowById[openFounder] && (
        <ProfileDrawer
          row={rowById[openFounder]} onClose={() => setOpenFounder(null)}
          queued={selected.includes(openFounder)}
          onQueue={() => setSelected((s) => (s.includes(openFounder) ? s : [...s, openFounder]))}
          onDraftNow={() => { setSelected((s) => (s.includes(openFounder) ? s : [...s, openFounder])); setOpenFounder(null); setStep('emails') }}
          status={tracker[openFounder]?.status}
        />
      )}

      <footer className="foot">
        Data: {db.startups.length} startups · {db.startups.reduce((n, s) => n + s.founders.length, 0)} founders, hand-curated from public sources.
        Everything you enter stays in this browser.
      </footer>
    </div>
  )
}
