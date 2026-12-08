import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Quizzes() {
  const [quizzes, setQuizzes] = useState([])
  const [notesMap, setNotesMap] = useState({})
  const [classesMap, setClassesMap] = useState({})
  const [readIds, setReadIds] = useState(new Set())
  const [bestScores, setBestScores] = useState({})
  const [role, setRole] = useState('student')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      const uid = authData?.user?.id

      if (uid) {
        const { data: prof } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle()
        if (prof?.role) setRole(prof.role)
      }

      const { data: qData, error: qErr } = await supabase
        .from('quizzes')
        .select('*')
        .order('created_at', { ascending: false })

      if (qErr) {
        setErr(qErr.message)
        setLoading(false)
        return
      }

      const visibleQuizzes = (qData || []).filter((q) => q.published !== false && q.is_published !== false)
      setQuizzes(visibleQuizzes)

      const [{ data: nData }, { data: cData }] = await Promise.all([
        supabase.from('notes').select('id, title'),
        supabase.from('classes').select('id, name')
      ])

      const nMap = {}
      for (const n of nData || []) nMap[n.id] = n.title
      setNotesMap(nMap)

      const cMap = {}
      for (const c of cData || []) cMap[c.id] = c.name
      setClassesMap(cMap)

      if (uid) {
        const [{ data: reads }, { data: attempts }] = await Promise.all([
          supabase.from('note_reads').select('note_id').eq('student_id', uid),
          supabase.from('attempts').select('quiz_id, score, total').eq('student_id', uid)
        ])

        setReadIds(new Set((reads || []).map((r) => r.note_id)))

        const scores = {}
        for (const a of attempts || []) {
          if (!scores[a.quiz_id] || a.score > scores[a.quiz_id].score) {
            scores[a.quiz_id] = { score: a.score, total: a.total }
          }
        }
        setBestScores(scores)
      }
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="center-note">Loading quizzes...</div>

  return (
    <>
      <h2>Quizzes ({quizzes.length})</h2>
      {err && <div className="notice error" style={{ marginBottom: '1rem' }}>{err}</div>}
      {quizzes.length === 0 ? (
        <div className="card"><p>No published quizzes available yet.</p></div>
      ) : (
        quizzes.map((q) => {
          const isLocked = role === 'student' && q.note_id && !readIds.has(q.note_id)
          const best = bestScores[q.id]

          return (
            <div className="card row-between" key={q.id}>
              <div>
                <b>{q.title}</b>
                <small style={{ display: 'block', marginTop: '0.2rem' }}>
                  {classesMap[q.class_id] || 'All classes'} · {q.duration_minutes || 15} min
                  {q.note_id && notesMap[q.note_id] ? ` · Note: ${notesMap[q.note_id]}` : ''}
                </small>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                {best && (
                  <b style={{ color: '#0f5132' }}>{best.score}/{best.total}</b>
                )}
                {isLocked ? (
                  <Link className="btn ghost sm" to={`/notes/${q.note_id}`}>
                    Read Notes First
                  </Link>
                ) : (
                  <Link className="btn sm" to={`/quizzes/${q.id}`}>
                    {best ? 'Retake' : 'Start'}
                  </Link>
                )}
              </div>
            </div>
          )
        })
      )}
    </>
  )
}
