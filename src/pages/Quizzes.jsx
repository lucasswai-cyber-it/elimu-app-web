import { useEffect, useState, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Quizzes() {
  const { isStaff, profile } = useAuth()
  const nav = useNavigate()
  const [quizzes, setQuizzes] = useState([])
  const [done, setDone] = useState({})
  const [readIds, setReadIds] = useState(new Set())

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('quizzes')
      .select('*, classes(name), notes(id, title, subject)')
      .order('created_at', { ascending: false })
    setQuizzes(data || [])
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
  }, [isStaff, profile.id])
  useEffect(() => { load() }, [load])

  async function create() {
    const { data, error } = await supabase
      .from('quizzes')
      .insert({ title: 'Quiz mpya', created_by: profile.id })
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
    if (!confirm(`Futa quiz "${qz.title}" pamoja na maswali na matokeo yake?`)) return
    await supabase.from('quizzes').delete().eq('id', qz.id)
    load()
  }

  return (
    <>
      <div className="row-between">
        <h2>Quiz</h2>
        {isStaff && <button className="btn" onClick={create}>Tengeneza quiz</button>}
      </div>

      <div className="card flush">
        {quizzes.length === 0 && <p className="muted pad">{isStaff ? 'Bado hujatengeneza quiz.' : 'Hakuna quiz kwa sasa.'}</p>}
        <ul className="list">
          {quizzes.map((qz) => {
            const attempt = done[qz.id]
            const locked = !isStaff && attempt && qz.allow_retake === false
            const needsNote = !isStaff && qz.note_id && !readIds.has(qz.note_id)
            return (
              <li key={qz.id}>
                <div>
                  <b>{qz.title}</b>
                  <small>
                    {qz.classes?.name || 'Madarasa yote'} · dakika {qz.duration_minutes}
                    {qz.notes ? ` · Somo: ${qz.notes.title}` : ''}
                    {qz.allow_retake === false ? ' · Jaribio moja' : ''}
                    {isStaff && (qz.published ? ' · Imechapishwa' : ' · Rasimu')}
                  </small>
                </div>
                <div className="tags">
                  {isStaff ? (
                    <>
                      <Link className="btn ghost sm" to={`/quizzes/${qz.id}/edit`}>Hariri</Link>
                      <button className="btn ghost sm" onClick={() => togglePublish(qz)}>{qz.published ? 'Ficha' : 'Chapisha'}</button>
                      <button className="btn danger sm" onClick={() => remove(qz)}>Futa</button>
                    </>
                  ) : (
                    <>
                      {attempt && (
                        <span className={`score ${attempt.score / attempt.total >= 0.5 ? 'pass' : 'fail'}`}>
                          {attempt.score}/{attempt.total}
                        </span>
                      )}
                      {locked ? (
                        <span className="tag">Imekamilika</span>
                      ) : needsNote ? (
                        <Link className="btn ghost sm" to={`/notes/${qz.note_id}`}>Soma Notes Kwanza</Link>
                      ) : (
                        <Link className="btn sm" to={`/quizzes/${qz.id}/take`}>{attempt ? 'Rudia' : 'Anza'}</Link>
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
