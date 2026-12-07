import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

function renderFormatted(text) {
  return (text || '').split('\n').map((line, i) => {
    const trimmed = line.trim()
    if (!trimmed) return <div key={i} style={{ height: '0.65rem' }} />
    if (trimmed.startsWith('### ')) return <h4 key={i} style={{ marginTop: '1.1rem', marginBottom: '0.35rem' }}>{trimmed.slice(4)}</h4>
    if (trimmed.startsWith('## ')) return <h3 key={i} style={{ marginTop: '1.3rem', marginBottom: '0.4rem' }}>{trimmed.slice(3)}</h3>
    if (trimmed.startsWith('# ')) return <h2 key={i} style={{ marginTop: '1.5rem', marginBottom: '0.5rem' }}>{trimmed.slice(2)}</h2>
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      return <li key={i} style={{ marginLeft: '1.25rem', lineHeight: 1.7 }}>{trimmed.slice(2)}</li>
    }
    return <p key={i} style={{ lineHeight: 1.75, margin: '0.4rem 0' }}>{line}</p>
  })
}

export default function ReadNote() {
  const { id } = useParams()
  const { isStaff, profile } = useAuth()
  const nav = useNavigate()
  const [note, setNote] = useState(null)
  const [quizzes, setQuizzes] = useState([])
  const [isRead, setIsRead] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    async function load() {
      const { data: n, error } = await supabase
        .from('notes')
        .select('*, classes(name)')
        .eq('id', id)
        .maybeSingle()
      if (error || !n) return setErr('Notes hazipatikani au huna ruhusa.')
      setNote(n)

      const { data: qz } = await supabase
        .from('quizzes')
        .select('id, title, duration_minutes')
        .eq('note_id', id)
        .eq('published', true)
      setQuizzes(qz || [])

      if (!isStaff) {
        const { data: r } = await supabase
          .from('note_reads')
          .select('note_id')
          .eq('note_id', id)
          .eq('student_id', profile.id)
          .maybeSingle()
        setIsRead(!!r)
      }
    }
    load()
  }, [id, isStaff, profile.id])

  async function markComplete(goQuizId) {
    setBusy(true)
    if (!isStaff && !isRead) {
      await supabase
        .from('note_reads')
        .upsert({ note_id: id, student_id: profile.id }, { onConflict: 'note_id,student_id' })
      setIsRead(true)
    }
    setBusy(false)
    if (goQuizId) nav(`/quizzes/${goQuizId}/take`)
  }

  if (err) return <div className="card"><div className="notice error">{err}</div><Link to="/notes">Rudi kwenye Notes</Link></div>
  if (!note) return <div className="center-note">Inapakia...</div>

  return (
    <>
      <div className="row-between">
        <div>
          <small className="muted">{note.subject} · {note.classes?.name || 'Madarasa yote'}</small>
          <h2 style={{ marginTop: 2 }}>{note.title}</h2>
        </div>
        <div className="tags">
          {isStaff && <Link className="btn ghost sm" to={`/notes/${id}/edit`}>Hariri</Link>}
          <Link to="/notes">Rudi</Link>
        </div>
      </div>

      <article className="card" style={{ padding: '1.25rem 1.5rem' }}>
        {note.summary && (
          <p className="muted" style={{ borderBottom: '1px solid #e5e7eb', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
            <b>Muhtasari:</b> {note.summary}
          </p>
        )}
        <div>{renderFormatted(note.content)}</div>
      </article>

      {!isStaff && (
        <div className="card">
          {quizzes.length > 0 ? (
            <>
              <h3>Quiz ya Mada Hii</h3>
              <p className="muted">Ukimaliza kusoma notes hizi, bonyeza kitufe hapo chini kuanza quiz:</p>
              <div className="tags" style={{ marginTop: '0.5rem' }}>
                {quizzes.map((qz) => (
                  <button
                    key={qz.id}
                    className="btn"
                    disabled={busy}
                    onClick={() => markComplete(qz.id)}
                  >
                    {isRead ? `Anza Quiz: ${qz.title}` : `Nimemaliza Kusoma — Anza ${qz.title}`}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="row-between">
              <span>{isRead ? '✓ Umeshamaliza kusoma notes hizi.' : 'Umeshamaliza kusoma notes hizi?'}</span>
              {!isRead ? (
                <button className="btn" disabled={busy} onClick={() => markComplete(null)}>
                  Nimemaliza Kusoma
                </button>
              ) : (
                <Link className="btn ghost" to="/quizzes">Nenda kwenye Quiz</Link>
              )}
            </div>
          )}
        </div>
      )}
    </>
  )
}
