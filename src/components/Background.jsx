import { useRef, useState } from 'react'
import { extractProfile, pdfToText } from '../lib/extract.js'
import { INSTITUTIONS, COMPANIES, SKILLS, INTERESTS, SECTORS } from '../lib/dictionaries.js'
import { ChipList, PickChips } from './Chips.jsx'

const CITIES = ['Bengaluru', 'Mumbai', 'New Delhi', 'Gurugram', 'Noida', 'Hyderabad', 'Chennai', 'Pune']
const STAGES = ['Early (Seed–Series B)', 'Growth', 'Late stage', 'Bootstrapped / profitable']

export default function Background({ profile, setProfile, onDone }) {
  const [status, setStatus] = useState(profile.education.length ? 'read' : 'idle')
  const [fileName, setFileName] = useState('')
  const [pasted, setPasted] = useState('')
  const [showPaste, setShowPaste] = useState(false)
  const [drag, setDrag] = useState(false)
  const inputRef = useRef()

  const set = (k) => (v) => setProfile((p) => ({ ...p, [k]: v }))
  const field = (k) => ({ value: profile[k], onChange: (e) => set(k)(e.target.value) })

  // Merge what the CV gave us without wiping anything the user already typed.
  const applyText = (text) => {
    const x = extractProfile(text)
    setProfile((p) => ({
      ...p,
      name: p.name || x.name, email: p.email || x.email,
      links: [...new Set([...p.links, ...x.links])],
      education: [...new Set([...p.education, ...x.education])],
      companies: [...new Set([...p.companies, ...x.companies])],
      skills: [...new Set([...p.skills, ...x.skills])],
      interests: [...new Set([...p.interests, ...x.interests])],
    }))
    setStatus('read')
  }

  const handleFile = async (file) => {
    if (!file) return
    setFileName(file.name)
    setStatus('reading')
    try {
      const text = file.type === 'application/pdf' || file.name.endsWith('.pdf') ? await pdfToText(file) : await file.text()
      if (!text.trim()) throw new Error('No text found (is it a scanned image?)')
      applyText(text)
    } catch (e) {
      setStatus('error:' + e.message)
    }
  }

  const loadSample = async () => {
    const text = await (await fetch('./sample_cv.txt')).text()
    setFileName('sample_cv.txt (fictional)')
    applyText(text)
    setProfile((p) => ({
      ...p,
      headline: p.headline || 'a 2025 computer science graduate who builds ML systems',
      proofPoint: p.proofPoint || 'I built StockLens, an LLM portfolio explainer with 1,200 users',
      targetRole: p.targetRole || 'backend or ML engineering',
      hometown: p.hometown || 'Kolkata', school: p.school || 'Delhi Public School, Kolkata',
      sectors: p.sectors.length ? p.sectors : ['AI', 'Fintech'], cities: p.cities.length ? p.cities : ['Bengaluru'],
    }))
  }

  const canContinue = profile.education.length + profile.companies.length + profile.skills.length > 0 && profile.name

  return (
    <section className="background">
      <div className="intro">
        <h1>Start with your background</h1>
        <p>We read your CV for the facts that make a cold email warm: where you studied, where you've worked, what you're good at
          and what you care about. Then we find founders who share them.</p>
      </div>

      <div className="bg-grid">
        <div className="col">
          <div className="card">
            <h3><span className="num">1</span> Upload your CV</h3>
            <div
              className={`dropzone ${drag ? 'drag' : ''}`}
              onClick={() => inputRef.current.click()}
              onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); handleFile(e.dataTransfer.files[0]) }}
            >
              <input ref={inputRef} type="file" accept=".pdf,.txt,.md" hidden onChange={(e) => handleFile(e.target.files[0])} />
              <div className="dz-icon">↑</div>
              <strong>{fileName || 'Drop a PDF here, or click to choose'}</strong>
              <small>
                {status === 'reading' && 'Reading…'}
                {status === 'read' && 'Done. Check what we read on the right.'}
                {status.startsWith('error') && <span className="err">{status.slice(6)}</span>}
                {status === 'idle' && 'PDF or text. Parsed in your browser and never uploaded.'}
              </small>
            </div>
            <div className="row gap">
              <button className="link" onClick={loadSample}>Try the sample CV</button>
              <span className="muted">·</span>
              <button className="link" onClick={() => setShowPaste((v) => !v)}>Paste text instead</button>
            </div>
            {showPaste && (
              <div className="paste">
                <textarea rows={6} placeholder="Paste your CV or LinkedIn 'About' and experience…" value={pasted} onChange={(e) => setPasted(e.target.value)} />
                <button className="secondary" disabled={!pasted.trim()} onClick={() => applyText(pasted)}>Read this</button>
              </div>
            )}
          </div>

          <div className="card">
            <h3><span className="num">2</span> A few answers</h3>
            <div className="form">
              <label>Your name<input {...field('name')} placeholder="Aarav Mehta" /></label>
              <label>Your email <small>test emails come here</small><input type="email" {...field('email')} placeholder="you@gmail.com" /></label>
              <label className="wide">One line about you <small>finishes "I'm…"</small>
                <input {...field('headline')} placeholder="a final-year CS student at NIT Trichy who loves backend systems" />
              </label>
              <label className="wide">Something you're proud of <small>one concrete result</small>
                <input {...field('proofPoint')} placeholder="I built a UPI expense tracker used by 3,000 students" />
              </label>
              <label>Roles you want<input {...field('targetRole')} placeholder="backend engineering" /></label>
              <label>Hometown<input {...field('hometown')} placeholder="Kolkata" /></label>
              <label className="wide">School (Class XII)<input {...field('school')} placeholder="DPS R.K. Puram" /></label>
            </div>
            <div className="prefs">
              <div className="pref"><span>Sectors you want</span><PickChips options={SECTORS} values={profile.sectors} onChange={set('sectors')} /></div>
              <div className="pref"><span>Cities</span><PickChips options={CITIES} values={profile.cities} onChange={set('cities')} /></div>
              <div className="pref"><span>Company stage</span><PickChips options={STAGES} values={profile.stages} onChange={set('stages')} /></div>
            </div>
          </div>
        </div>

        <div className="col">
          <div className="card read-panel">
            <h3>What we read</h3>
            <p className="muted small">These facts drive matching and emails. Remove anything wrong and add anything we missed.
              Only things listed here will ever be mentioned in an email.</p>
            <ChipList label="Education" values={profile.education} onChange={set('education')} suggestions={INSTITUTIONS.map((i) => i.name)} placeholder="Add a college…" />
            <ChipList label="Companies" values={profile.companies} onChange={set('companies')} suggestions={COMPANIES.map((c) => c[0])} placeholder="Add a company…" hint="internships count" />
            <ChipList label="Skills" values={profile.skills} onChange={set('skills')} suggestions={Object.keys(SKILLS)} placeholder="Add a skill…" />
            <ChipList label="Interests" values={profile.interests} onChange={set('interests')} suggestions={INTERESTS} placeholder="Add an interest…" hint="clubs, sports, hobbies" />
            <ChipList label="Links" values={profile.links} onChange={set('links')} placeholder="linkedin.com/in/…" hint="added to your signature" />
            <button className="primary cta" disabled={!canContinue} onClick={onDone}>
              Find my people →
            </button>
            {!canContinue && <small className="muted">Add your name and at least one college, company or skill to continue.</small>}
          </div>
        </div>
      </div>
    </section>
  )
}
