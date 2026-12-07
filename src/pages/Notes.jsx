import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Notes() {
  const { isStaff, profile } = useAuth()
  const nav = useNavigate()
  const [notes, setNotes] = useState([])
  const [readIds, setReadIds] = useState(new Set())
  const [subject, setSubject] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('notes')
      .select('*, classes(name)')
      .order('subject')
      .order('position')
      .order('created_at', { ascending: false })
    setNotes(data || [])

    if (!isStaff) {
      const { data: reads } = await supabase
        .from('note_reads')
        .select('note_id')
        .eq('student_id', profile.id)
      setReadIds(new Set((reads || []).map((r) => r.note_id)))
    }
  }, [isStaff, profile.id])

  useEffect(() => { load() }, [load])

  async function create() {
    const { data, error } = await supabase
      .from('notes')
      .insert({
        subject: 'Subject of 1',
        title: 'Mada mpya',
        content: '',
        created_by: profile.id,
      })
      .select()
      .single()
    if (!error) nav(`/notes/${data.id}/edit`)
    else alert(error.message)
  }

  async function togglePublish(n) {
    await supabase.from('notes').update({ published: !n.published }).eq('id', n.id)
    load()
  }

  async function remove(n) {
    if (!confirm(`Delete notes "${n.title}"?`)) return
    await supabase.from('notes').delete().eq('id', n.id)
    load()
  }

  const subjects = [...new Set(notes.map((n) => n.subject).filter(Boolean))]
  const shown = subject ? notes.filter((n) => n.subject === subject) : notes

  return (
    <>
      <div className="row-between">
        <h2>Notes za Masomo</h2>
        {isStaff && <button className="btn" onClick={create}>Ongeza Notes</button>}
      </div>

      {subjects.length > 0 && (
        <div className="toolbar">
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            <option value="">All Subjects ({notes.length})</option>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      )}

      <div className="card flush">
        {shown.length === 0 && (
          <p className="muted pad">
            {isStaff ? 'Bado hujaweka notes za masomo. Bonyeza "Ongeza Notes" kuanza.' : 'No notes available zilizochapishwa kwa sasa.'}
          </p>
        )}
        <ul className="list">
          {shown.map((n) => {
            const isRead = readIds.has(n.id)
            return (
              <li key={n.id}>
                <div>
                  <b>{n.title}</b>
                  <small>
                    {n.subject} · {n.classes?.name || 'All classes'}
                    {isStaff && (n.published ? ' · Published' : ' · Draft')}
                  </small>
                  {n.summary && <small className="muted" style={{ display: 'block', marginTop: 2 }}>{n.summary}</small>}
                </div>
                <div className="tags">
                  {isStaff ? (
                    <>
                      <Link className="btn ghost sm" to={`/notes/${n.id}`}>Read</Link>
                      <Link className="btn ghost sm" to={`/notes/${n.id}/edit`}>Edit</Link>
                      <button className="btn ghost sm" onClick={() => togglePublish(n)}>
                        {n.published ? 'Unpublish' : 'Publish'}
                      </button>
                      <button className="btn danger sm" onClick={() => remove(n)}>Delete</button>
                    </>
                  ) : (
                    <>
                      {isRead && <span className="tag">✓ Umesoma</span>}
                      <Link className="btn sm" to={`/notes/${n.id}`}>
                        {isRead ? 'Read tena' : 'Read Notes'}
                      </Link>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}



