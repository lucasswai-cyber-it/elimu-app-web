import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

const roleLabel = { admin: 'Msimamizi', teacher: 'Mwalimu', student: 'Mwanafunzi' }

export default function Students() {
  const { isAdmin, profile: me } = useAuth()
  const [people, setPeople] = useState([])
  const [classes, setClasses] = useState([])
  const [enrolls, setEnrolls] = useState([])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('student')
  const [edit, setEdit] = useState(null)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const [p, c, e] = await Promise.all([
      supabase.from('profiles').select('*').order('full_name'),
      supabase.from('classes').select('*').order('name'),
      supabase.from('enrollments').select('*'),
    ])
    setPeople(p.data || [])
    setClasses(c.data || [])
    setEnrolls(e.data || [])
  }, [])
  useEffect(() => { load() }, [load])

  const shown = people.filter((p) =>
    (filter === 'all' || p.role === filter) &&
    `${p.full_name} ${p.email} ${p.reg_no || ''}`.toLowerCase().includes(q.toLowerCase())
  )
  const classesOf = (id) => enrolls.filter((e) => e.student_id === id).map((e) => e.class_id)

  function open(p) {
    setErr('')
    setEdit({ ...p, class_ids: classesOf(p.id) })
  }

  async function save(e) {
    e.preventDefault()
    setErr('')
    const patch = { full_name: edit.full_name, reg_no: edit.reg_no, phone: edit.phone }
    if (isAdmin) patch.role = edit.role
    const { error } = await supabase.from('profiles').update(patch).eq('id', edit.id)
    if (error) return setErr(error.message)

    const before = classesOf(edit.id)
    const add = edit.class_ids.filter((c) => !before.includes(c))
    const del = before.filter((c) => !edit.class_ids.includes(c))
    if (add.length) await supabase.from('enrollments').insert(add.map((class_id) => ({ class_id, student_id: edit.id })))
    for (const class_id of del) await supabase.from('enrollments').delete().eq('class_id', class_id).eq('student_id', edit.id)
    setEdit(null)
    load()
  }

  async function remove() {
    if (!confirm(`Futa ${edit.full_name}? Matokeo yake yote yatafutwa pia.`)) return
    const { error } = await supabase.from('profiles').delete().eq('id', edit.id)
    if (error) return setErr(error.message)
    setEdit(null)
    load()
  }

  const toggleClass = (id) =>
    setEdit({ ...edit, class_ids: edit.class_ids.includes(id) ? edit.class_ids.filter((c) => c !== id) : [...edit.class_ids, id] })

  return (
    <>
      <h2>Wanafunzi</h2>
      <p className="muted">Wanafunzi hujisajili wenyewe kwenye ukurasa wa kuingia. Hapa unahariri taarifa zao na kuwaweka kwenye madarasa.</p>

      <div className="toolbar">
        <input placeholder="Tafuta jina, barua pepe au namba..." value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="student">Wanafunzi</option>
          <option value="teacher">Walimu</option>
          <option value="admin">Wasimamizi</option>
          <option value="all">Wote</option>
        </select>
      </div>

      <div className="card flush">
        {shown.length === 0 && <p className="muted pad">Hakuna aliyepatikana.</p>}
        <ul className="list">
          {shown.map((p) => (
            <li key={p.id} className="clickable" onClick={() => open(p)}>
              <div>
                <b>{p.full_name || '(bila jina)'}</b>
                <small>{p.email}{p.reg_no ? ` · ${p.reg_no}` : ''}</small>
              </div>
              <div className="tags">
                {classesOf(p.id).map((cid) => (
                  <span className="tag" key={cid}>{classes.find((c) => c.id === cid)?.name}</span>
                ))}
                {p.role !== 'student' && <span className="tag alt">{roleLabel[p.role]}</span>}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {edit && (
        <div className="modal-bg" onClick={() => setEdit(null)}>
          <form className="modal card" onClick={(e) => e.stopPropagation()} onSubmit={save}>
            <h3>Hariri mtumiaji</h3>
            <label>Jina kamili
              <input required value={edit.full_name || ''} onChange={(e) => setEdit({ ...edit, full_name: e.target.value })} />
            </label>
            <label>Namba ya usajili
              <input value={edit.reg_no || ''} onChange={(e) => setEdit({ ...edit, reg_no: e.target.value })} />
            </label>
            <label>Simu
              <input value={edit.phone || ''} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} />
            </label>
            {isAdmin && (
              <label>Wadhifa
                <select value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })}>
                  <option value="student">Mwanafunzi</option>
                  <option value="teacher">Mwalimu</option>
                  <option value="admin">Msimamizi</option>
                </select>
              </label>
            )}
            <fieldset>
              <legend>Madarasa</legend>
              {classes.length === 0 && <p className="muted">Tengeneza darasa kwanza kwenye ukurasa wa Madarasa.</p>}
              {classes.map((c) => (
                <label className="check" key={c.id}>
                  <input type="checkbox" checked={edit.class_ids.includes(c.id)} onChange={() => toggleClass(c.id)} />
                  {c.name}
                </label>
              ))}
            </fieldset>
            {err && <div className="notice error">{err}</div>}
            <div className="actions">
              {isAdmin && edit.id !== me.id && <button type="button" className="btn danger" onClick={remove}>Futa</button>}
              <span className="spacer" />
              <button type="button" className="btn ghost" onClick={() => setEdit(null)}>Ghairi</button>
              <button className="btn">Hifadhi</button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
