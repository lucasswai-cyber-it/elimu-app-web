import MarkdownBody from '../components/MarkdownBody'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function ReadNote() {
  const { id } = useParams()
  const [uid, setUid] = useState(null)
  const [role, setRole] = useState('student')
  const [note, setNote] = useState(null)
  const [className, setClassName] = useState('All classes')
  const [quiz, setQuiz] = useState(null)
  const [read, setRead] = useState(false)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      const userId = authData?.user?.id || null
      setUid(userId)

      if (userId) {
        const { data: prof } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle()
        if (prof?.role) setRole(prof.role)
      }

      const { data: n } = await supabase.from('notes').select('*').eq('id', id).maybeSingle()
      setNote(n)

      if (n?.class_id) {
        const { data: c } = await supabase.from('classes').select('name').eq('id', n.class_id).maybeSingle()
        if (c?.name) setClassName(c.name)
      }

      const { data: q } = await supabase
        .from('quizzes')
        .select('id, title')
        .eq('note_id', id)
        .maybeSingle()
      setQuiz(q)

      if (userId) {
        const { data: r } = await supabase
          .from('note_reads')
          .select('note_id')
          .eq('note_id', id)
          .eq('student_id', userId)
          .maybeSingle()
        setRead(!!r)
      }
    }
    load()
  }, [id])

  async function markAsRead() {
    if (!uid || saving) return
    setSaving(true)
    setErr('')

    const { error } = await supabase
      .from('note_reads')
      .upsert(
        { note_id: id, student_id: uid },
        { onConflict: 'note_id,student_id' }
      )

    if (error) {
      const { error: insErr } = await supabase
        .from('note_reads')
        .insert({ note_id: id, student_id: uid })
      if (insErr && !insErr.message?.toLowerCase().includes('duplicate')) {
        setSaving(false)
        return setErr('Failed to save progress: ' + insErr.message)
      }
    }

    setRead(true)
    setSaving(false)
    setMsg('Marked as completed! You can now start the quiz.')
  }

  if (!note) return <div className="center-note">Loading notes...</div>

  return (
    <div className="card">
      <div className="row-between" style={{ marginBottom: '0.75rem' }}>
        <Link className="btn ghost sm" to="/notes">← Back to Notes</Link>
        <span className="tag">{className}</span>
      </div>

      <h2>{note.title}</h2>

      {err && <div className="notice error" style={{ margin: '0.75rem 0' }}>{err}</div>}
      {msg && <div className="notice ok" style={{ margin: '0.75rem 0' }}>{msg}</div>}

      <div className="note-body" style={{ whiteSpace: 'pre-wrap', lineHeight: 1.7, margin: '1.25rem 0' }}>
        <MarkdownBody content={note.content} />
      </div>

      {note.file_url && (
        <div style={{ margin: '1rem 0' }}>
          <a className="btn ghost sm" href={note.file_url} target="_blank" rel="noreferrer">
            Open Attached Material
          </a>
        </div>
      )}

      <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '1.25rem 0' }} />

      <div className="actions">
        {role === 'student' && (
          <button
            type="button"
            className={`btn ${read ? 'ghost' : ''}`}
            disabled={read || saving}
            onClick={markAsRead}
          >
            {saving ? 'Saving...' : read ? 'Completed ✓' : 'Mark as Read'}
          </button>
        )}

        {quiz && (
          read || role !== 'student' ? (
            <Link className="btn" to={`/quizzes/${quiz.id}`}>Start Quiz</Link>
          ) : (
            <button type="button" className="btn ghost" disabled title="Click Mark as Read first">
              Start Quiz (Mark as Read first)
            </button>
          )
        )}
      </div>
    </div>
  )
}


