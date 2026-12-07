import { useMemo, useState } from 'react'
import { Avatar, ReasonChip } from './Chips.jsx'

export default function People({ rows, total, onePerCompany, setOnePerCompany, selected, setSelected, tracker, onOpen, onDraft }) {
  const [q, setQ] = useState('')
  const [sector, setSector] = useState('All')
  const [city, setCity] = useState('All')
  const [personalOnly, setPersonalOnly] = useState(false)

  const sectors = useMemo(() => ['All', ...new Set(rows.map((r) => r.startup.sector))], [rows])
  const cities = useMemo(() => ['All', ...new Set(rows.map((r) => r.startup.city))], [rows])

  const shown = rows.filter((r) =>
    (sector === 'All' || r.startup.sector === sector) &&
    (city === 'All' || r.startup.city === city) &&
    (!personalOnly || r.personal) &&
    (!q || `${r.founder.name} ${r.startup.name} ${r.founder.role} ${r.startup.sub_sector}`.toLowerCase().includes(q.toLowerCase())),
  )
  const max = Math.max(1, ...rows.map((r) => r.score))
  // Show personal connections before company-fit reasons, like Mapped's "Connection" column.
  const PERSONAL = ['university', 'highSchool', 'company', 'hometown', 'homeState', 'family', 'interest']
  const display = (reasons) => [...reasons].sort((a, b) => PERSONAL.includes(b.type) - PERSONAL.includes(a.type) || b.weight - a.weight)
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const personalCount = rows.filter((r) => r.personal).length

  return (
    <section>
      <div className="section-head">
        <div>
          <h1>Find the right people</h1>
          <p className="muted"><strong>{rows.length}</strong> founders ranked for you{onePerCompany ? ` (best one per startup, from ${total})` : ''}.
            {' '}<strong>{personalCount}</strong> share something personal with you.</p>
        </div>
        <button className="primary" disabled={!selected.length} onClick={onDraft}>
          Write {selected.length || ''} email{selected.length === 1 ? '' : 's'} →
        </button>
      </div>

      <div className="filters">
        <input className="search" placeholder="Search name, startup, role…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={sector} onChange={(e) => setSector(e.target.value)}>{sectors.map((s) => <option key={s}>{s}</option>)}</select>
        <select value={city} onChange={(e) => setCity(e.target.value)}>{cities.map((s) => <option key={s}>{s}</option>)}</select>
        <label className="check"><input type="checkbox" checked={personalOnly} onChange={(e) => setPersonalOnly(e.target.checked)} /> Personal connection only</label>
        <label className="check" title="Avoid emailing several co-founders of the same startup at once."><input type="checkbox" checked={onePerCompany} onChange={(e) => setOnePerCompany(e.target.checked)} /> One founder per startup</label>
        {shown.length > 0 && (
          <button className="link" onClick={() => setSelected((s) => [...new Set([...s, ...shown.slice(0, 10).map((r) => r.founder.id)])])}>Select top 10</button>
        )}
      </div>

      <div className="table-wrap">
        <table className="people">
          <thead>
            <tr><th></th><th>#</th><th>Person</th><th>Role</th><th>Startup</th><th>Location</th><th>Connection</th><th>Match</th></tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const id = r.founder.id
              const st = tracker[id]?.status
              return (
                <tr key={id} onClick={() => onOpen(r)} className={selected.includes(id) ? 'sel' : ''}>
                  <td onClick={(e) => e.stopPropagation()}>
                    <input type="checkbox" aria-label={`Select ${r.founder.name}`} checked={selected.includes(id)} onChange={() => toggle(id)} />
                  </td>
                  <td className="rank">{r.rank}</td>
                  <td>
                    <div className="person">
                      <Avatar name={r.founder.name} />
                      <div><strong>{r.founder.name}</strong>{st && st !== 'drafted' && <span className={`status-dot s-${st}`}>{st.replace('_', ' ')}</span>}</div>
                    </div>
                  </td>
                  <td className="muted">{r.founder.role}</td>
                  <td><strong>{r.startup.name}</strong><div className="muted small">{r.startup.sub_sector}</div></td>
                  <td className="muted">{r.startup.city}</td>
                  <td><div className="reasons">{display(r.reasons).slice(0, 3).map((x) => <ReasonChip key={x.type + x.label} r={x} />)}{r.reasons.length > 3 && <span className="more">+{r.reasons.length - 3}</span>}</div></td>
                  <td><div className="meter" title={`Score ${r.score}`}><i style={{ width: `${(r.score / max) * 100}%` }} /></div></td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!shown.length && <p className="empty">No founders match these filters.</p>}
      </div>
      <p className="muted small legend">
        <span className="reason r-strong">Strong</span> same college, school or company ·
        <span className="reason r-mid">Personal</span> hometown, fellow IITian, shared interest ·
        <span className="reason r-fit">Fit</span> sector and skills · hover a chip to see why.
      </p>
    </section>
  )
}
