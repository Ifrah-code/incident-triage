import { useEffect, useState } from 'react'

const css = `
  body { margin: 0; background: #eef1f4; color: #17212b; color-scheme: light;
         font-family: -apple-system, "Segoe UI", sans-serif; }
  #root { width: auto; max-width: none; margin: 0; padding: 0; border: 0; display: block; text-align: left; }
  h1, h2, h3 { color: #17212b; margin: 0 0 12px; letter-spacing: 0; }
  h1 { font-size: 24px; } h2 { font-size: 20px; } h3 { font-size: 16px; }
  .page { max-width: 1040px; margin: 0 auto; padding: 24px 16px; }
  .layout { display: grid; grid-template-columns: 340px 1fr; gap: 20px; align-items: start; }
  @media (max-width: 760px) { .layout { grid-template-columns: 1fr; } }
  .panel { background: #fff; border: 1px solid #d5dce3; border-radius: 10px; padding: 18px; margin-bottom: 16px; }
  button, input, textarea { font: inherit; }
  button { cursor: pointer; border: 1px solid #c3ccd5; background: #fff; color: #17212b;
           border-radius: 6px; padding: 8px 14px; }
  button:disabled { opacity: .6; cursor: wait; }
  button.main { background: #1d4ed8; border-color: #1d4ed8; color: #fff; }
  button.chosen { background: #17212b; color: #fff; }
  input, textarea { box-sizing: border-box; width: 100%; padding: 8px 10px; margin-bottom: 8px;
                    border: 1px solid #c3ccd5; border-radius: 6px; background: #fff; color: #17212b; }
  .item { display: flex; gap: 10px; width: 100%; text-align: left; margin-bottom: 8px; border-left: 5px solid #9aa6b2; }
  .item.active { background: #e8efff; }
  .P1 { border-left-color: #c62828; } .P2 { border-left-color: #e8710a; }
  .P3 { border-left-color: #c9a100; } .P4 { border-left-color: #2e7d32; }
  .tag { margin-left: auto; white-space: nowrap; font-size: 13px; color: #52606d; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
  .suggestion { white-space: pre-wrap; line-height: 1.6; background: #f4f7fb; border-radius: 8px; padding: 14px; }
  .note { background: #17212b; color: #fff; border-radius: 6px; padding: 10px 14px; }
`

const empty = { title: '', service: '', description: '' }

export default function App() {
  const [incidents, setIncidents] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(empty)
  const [suggestion, setSuggestion] = useState('')
  const [resolution, setResolution] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const selected = incidents.find(i => i.id === selectedId)
  const visible = incidents.filter(i =>
    `${i.title} ${i.service || ''}`.toLowerCase().includes(search.toLowerCase()))

  async function call(url, method = 'GET', body) {
    const res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    })
    if (!res.ok) throw new Error()
    return res
  }

  async function load() {
    try {
      setIncidents(await (await call('/api/incidents')).json())
    } catch {
      setMessage('Could not load incidents. Check that Spring Boot is running.')
    }
  }

  useEffect(() => { load() }, [])

  function select(incident) {
    setSelectedId(incident.id)
    setSuggestion('')
    setResolution(incident.resolution || '')
    setMessage('')
  }

  async function addIncident(event) {
    event.preventDefault()
    try {
      const saved = await (await call('/api/incidents', 'POST', form)).json()
      setForm(empty)
      await load()
      select(saved)
      setMessage('Incident added')
    } catch {
      setMessage('Could not add. Enter a title and description.')
    }
  }

  async function save(changes, success) {
    try {
      await call(`/api/incidents/${selectedId}`, 'PATCH', changes)
      await load()
      setMessage(success)
    } catch {
      setMessage('Could not save. Try again.')
    }
  }

  async function getSuggestion() {
    setLoading(true)
    setSuggestion('')
    try {
      const text = await (await call(`/api/incidents/${selectedId}/suggest`)).text()
      setSuggestion(text.replaceAll('**', ''))
    } catch {
      setSuggestion('Could not get a suggestion. Try again.')
    }
    setLoading(false)
  }

  const field = name => ({
    value: form[name],
    onChange: e => setForm({ ...form, [name]: e.target.value })
  })

  return (
    <main className="page">
      <style>{css}</style>
      <h1>AI Incident Triage Assistant</h1>
      {message && <p className="note" role="status">{message}</p>}

      <div className="layout">
        <aside>
          <div className="panel">
            <h3>Incidents</h3>
            <input placeholder="Search by title or service" value={search}
                   onChange={e => setSearch(e.target.value)} />
            {visible.length === 0 && <p>No incidents found.</p>}
            {visible.map(i => (
              <button key={i.id} disabled={loading} onClick={() => select(i)}
                      className={`item ${i.priority || ''} ${i.id === selectedId ? 'active' : ''}`}>
                <span>#{i.id} {i.title}</span>
                <span className="tag">{i.priority || 'Not set'}</span>
              </button>
            ))}
          </div>

          <form className="panel" onSubmit={addIncident}>
            <h3>New incident</h3>
            <input placeholder="Title" required {...field('title')} />
            <input placeholder="Service, e.g. order-service" {...field('service')} />
            <textarea placeholder="What is happening?" rows="3" required {...field('description')} />
            <button className="main" disabled={loading}>Add incident</button>
          </form>
        </aside>

        <section className="panel">
          {!selected ? (
            <p>Choose an incident from the list, or add a new one.</p>
          ) : (
            <>
              <h2>#{selected.id} {selected.title}</h2>
              <p><strong>Service:</strong> {selected.service || 'Not given'}</p>
              <p>{selected.description}</p>

              <div className="row">
                <button className="main" onClick={getSuggestion} disabled={loading}>
                  {loading ? 'Getting suggestion...' : 'Get AI suggestion'}
                </button>
              </div>
              {suggestion && <div className="suggestion">{suggestion}</div>}

              <h3 style={{ marginTop: 20 }}>Your priority</h3>
              <div className="row">
                {['P1', 'P2', 'P3', 'P4'].map(p => (
                  <button key={p} className={selected.priority === p ? 'chosen' : ''}
                          onClick={() => save({ priority: p }, `Priority saved as ${p}`)}>
                    {p}
                  </button>
                ))}
              </div>

              <h3>Resolution</h3>
              <textarea placeholder="How was it fixed?" rows="3" value={resolution}
                        onChange={e => setResolution(e.target.value)} />
              <button disabled={!resolution.trim()}
                      onClick={() => save({ resolution }, 'Resolution saved')}>
                Save resolution
              </button>
            </>
          )}
        </section>
      </div>
    </main>
  )
}