import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Quizzes() {
  const { isStaff, profile } = useAuth()
  const nav = useNavigate()
  const [quizzes, setQuizzes] = useState([])
  const [notesMap, setNotesMap] = useState({})
  const [done, setDone] = useState({})
  const [readIds, setReadIds] = useState(new Set())
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    setErr('')
    const { data, error } = await supabase
      .from('quizzes')
      .select('*, classes(name)')
      .order('created_at', { ascending: false })

    if (error) {
      setErr(error.message)
      setQuizzes([])
      setLoading(false)
      return
    }
    setQuizzes(data || [])

    // Vuta notes kando ili isizuie quiz kuonekana hata kama notes bado hazijawekwa
    const { data: notesData } = await supabase.from('notes').select('id, title, subject')
    if (notesData) {
      const nm = {}
      notesData.forEach((n) => { nm[n.id] = n })
      setNotesMap(nm)
    }

    if (!isStaff) {
      const [{ data: at }, { data: reads }] = await Promise.all([
        supabase
          .from('attempts')
          .select('quiz_id, score, total')
          .eq('student_id', profile.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('note_reads')
          .select('note_id')
          .eq('student_id', profile.id),
      ])
      const m = {}
      ;(at || []).forEach((a) => { if (!m[a.quiz_id]) m[a.quiz_id] = a })
      setDone(m)
      setReadIds(new Set((reads || []).map((r) => r.note_id)))
    }
    setLoading(false)
  }, [isStaff, profile.id])

  useEffect(() => { load() }, [load])

  async function create() {
    const { data, error } = await supabase
      .from('quizzes')
      .insert({ title: 'New Quiz', created_by: profile.id })
      .select()
      .single()
    if (!error) nav(`/quizzes/${data.id}/edit`)
    else alert(error.message)
  }

  async function togglePublish(qz) {
    await supabase.from('quizzes').update({ published: !qz.published }).eq('id', qz.id)
    load()
  }

  async function remove(qz) {
    if (!confirm(`Delete quiz "${qz.title}" along with all its questions and results?`)) return
    await supabase.from('quizzes').delete().eq('id', qz.id)
    load()
  }

  return (
    <>
      <div className="row-between">
        <h2>Quizzes ({quizzes.length})</h2>
        {isStaff && <button className="btn" onClick={create}>Create Quiz</button>}
      </div>

      {err && <div className="notice error" style={{ marginBottom: '1rem' }}>Error: {err}</div>}

      <div className="card flush">
        {loading && <p className="muted pad">Loading quizzes...</p>}
        {!loading && quizzes.length === 0 && (
          <p className="muted pad">{isStaff ? 'You have not created any quizzes yet.' : 'No quizzes available right now.'}</p>
        )}
        <ul className="list">
          {quizzes.map((qz) => {
            const attempt = done[qz.id]
            const locked = !isStaff && attempt && qz.allow_retake === false
            const linkedNote = qz.note_id ? notesMap[qz.note_id] : null
            const needsNote = !isStaff && qz.note_id && !readIds.has(qz.note_id)
            return (
              <li key={qz.id}>
                <div>
                  <b>{qz.title}</b>
                  <small>
                    {qz.classes?.name || 'All classes'} · min {qz.duration_minutes}
                    {linkedNote ? ` · Module: ${linkedNote.title}` : ''}
                    {qz.allow_retake === false ? ' · Single attempt' : ''}
                    {isStaff && (qz.published ? ' · Published' : ' · Draft')}
                  </small>
                </div>
                <div className="tags">
                  {isStaff ? (
                    <>
                      <Link className="btn ghost sm" to={`/quizzes/${qz.id}/edit`}>Edit</Link>
                      <button className="btn ghost sm" onClick={() => togglePublish(qz)}>{qz.published ? 'Unpublish' : 'Publish'}</button>
                      <button className="btn danger sm" onClick={() => remove(qz)}>Delete</button>
                    </>
                  ) : (
                    <>
                      {attempt && (
                        <span className={`score ${attempt.score / attempt.total >= 0.5 ? 'pass' : 'fail'}`}>
                          {attempt.score}/{attempt.total}
                        </span>
                      )}
                      {locked ? (
                        <span className="tag">Completed</span>
                      ) : needsNote ? (
                        <Link className="btn ghost sm" to={`/notes/${qz.note_id}`}>Read Notes First</Link>
                      ) : (
                        <Link className="btn sm" to={`/quizzes/${qz.id}/take`}>{attempt ? 'Retake' : 'Start'}</Link>
                      )}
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






