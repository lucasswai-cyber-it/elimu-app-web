import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../supabaseClient'

export default function Classes() {
  const [classes, setClasses] = useState([])
  const [counts, setCounts] = useState({})
  const [form, setForm] = useState({ name: '', description: '' })
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('classes').select('*').order('name')
    setClasses(data || [])
    const { data: en } = await supabase.from('enrollments').select('class_id')
    const c = {}
    ;(en || []).forEach((e) => { c[e.class_id] = (c[e.class_id] || 0) + 1 })
    setCounts(c)
  }, [])
  useEffect(() => { load() }, [load])

  async function add(e) {
    e.preventDefault()
    setErr('')
    const { error } = await supabase.from('classes').insert({ name: form.name.trim(), description: form.description.trim() || null })
    if (error) return setErr(error.message)
    setForm({ name: '', description: '' })
    load()
  }

  async function rename(c) {
    const name = prompt('New class name', c.name)
    if (!name || name === c.name) return
    await supabase.from('classes').update({ name }).eq('id', c.id)
    load()
  }

  async function remove(c) {
    if (!confirm(`Delete class "${c.name}"? Students will not be deleted, only removed from this class.`)) return
    await supabase.from('classes').delete().eq('id', c.id)
    load()
  }

  return (
    <>
      <h2>Classes</h2>
      <form className="card inline-form" onSubmit={add}>
        <input required placeholder="Class name (e.g. BCS Year 2)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        <button className="btn">Add Class</button>
      </form>
      {err && <div className="notice error">{err}</div>}

      <div className="card flush">
        {classes.length === 0 && <p className="muted pad">No classes yet. Add your first class above.</p>}
        <ul className="list">
          {classes.map((c) => (
            <li key={c.id}>
              <div>
                <b>{c.name}</b>
                <small>{counts[c.id] || 0} students{c.description ? ` · ${c.description}` : ''}</small>
              </div>
              <div className="tags">
                <button className="btn ghost sm" onClick={() => rename(c)}>Rename</button>
                <button className="btn danger sm" onClick={() => remove(c)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}







