import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Quizzes() {
  const { isStaff } = useAuth()
  const [quizzes, setQuizzes] = useState([])
  const [subjects, setSubjects] = useState({})
  const [attemptCounts, setAttemptCounts] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data: authData } = await supabase.auth.getUser()
      const uid = authData?.user?.id || null

      const [{ data: qz }, { data: sub }] = await Promise.all([
        supabase.from('quizzes').select('*').order('created_at', { ascending: false }),
        supabase.from('subjects').select('id, name')
      ])

      const subMap = {}
      ;(sub || []).forEach((s) => {
        subMap[s.id] = s.name
      })
      setSubjects(subMap)
      setQuizzes(qz || [])

      if (uid) {
        const { data: atts } = await supabase
          .from('attempts')
          .select('quiz_id')
          .eq('student_id', uid)
        const counts = {}
        ;(atts || []).forEach((a) => {
          counts[a.quiz_id] = (counts[a.quiz_id] || 0) + 1
        })
        setAttemptCounts(counts)
      }

      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="center-note">Loading quizzes...</div>

  return (
    <div>
      <div className="row-between" style={{ marginBottom: '1rem' }}>
        <h2>Quizzes & Assessments</h2>
        {isStaff && (
          <Link className="btn sm" to="/quizzes/new/edit">
            + Create Quiz
          </Link>
        )}
      </div>

      {quizzes.length === 0 ? (
        <div className="card">
          <p>No quizzes available yet.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '0.85rem' }}>
          {quizzes.map((q) => {
            const used = attemptCounts[q.id] || 0
            const max = 2
            const locked = used >= max
            return (
              <div key={q.id} className="card row-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <span className="tag" style={{ background: '#ecfdf5', color: '#0f5132', fontWeight: 700, marginBottom: '0.35rem', display: 'inline-block' }}>
                    {subjects[q.subject_id] || 'General Assessment'}
                  </span>
                  <h3 style={{ margin: '0.2rem 0' }}>{q.title}</h3>
                  {q.description && <p style={{ color: '#4b5563', fontSize: '0.9rem', margin: '0.25rem 0' }}>{q.description}</p>}
                  <small style={{ color: '#6b7280' }}>
                    Time Limit: 5 mins • Attempts: {used}/{max}
                  </small>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {isStaff && (
                    <Link className="btn ghost sm" to={`/quizzes/${q.id}/edit`}>
                      Edit
                    </Link>
                  )}
                  <Link
                    className={`btn sm ${locked ? 'ghost' : ''}`}
                    to={`/quizzes/${q.id}`}
                    style={locked ? { opacity: 0.7 } : undefined}
                  >
                    {locked ? 'Max Attempts Reached (2/2)' : 'Attempt Quiz →'}
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
