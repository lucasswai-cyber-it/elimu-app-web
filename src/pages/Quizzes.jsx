import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function Quizzes() {
  const { user, profile } = useAuth()
  const [quizzes, setQuizzes] = useState([])
  const [readIds, setReadIds] = useState(new Set())
  const [bestScores, setBestScores] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: qData } = await supabase
        .from('quizzes')
        .select('*, classes(name), notes(title, module)')
        .eq('published', true)
        .order('created_at', { ascending: false })
      setQuizzes(qData || [])

      if (user?.id) {
        const [{ data: reads }, { data: attempts }] = await Promise.all([
          supabase.from('note_reads').select('note_id').eq('student_id', user.id),
          supabase.from('attempts').select('quiz_id, score, total').eq('student_id', user.id)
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
  }, [user?.id])

  if (loading) return <div className="center-note">Loading quizzes...</div>

  return (
    <>
      <h2>Quizzes ({quizzes.length})</h2>
      {quizzes.length === 0 ? (
        <div className="card"><p>No published quizzes available yet.</p></div>
      ) : (
        quizzes.map((q) => {
          const isLocked = profile?.role === 'student' && q.note_id && !readIds.has(q.note_id)
          const best = bestScores[q.id]

          return (
            <div className="card row-between" key={q.id}>
              <div>
                <b>{q.title}</b>
                <small style={{ display: 'block', marginTop: '0.2rem' }}>
                  {q.classes?.name || 'All classes'} · {q.duration_minutes || 15} min
                  {q.notes?.title ? ` · Module: ${q.notes.title}` : ''}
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
