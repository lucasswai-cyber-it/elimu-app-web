import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import CertificateModal from '../components/CertificateModal'

export default function Results() {
  const [attempts, setAttempts] = useState([])
  const [quizzesMap, setQuizzesMap] = useState({})
  const [studentsMap, setStudentsMap] = useState({})
  const [role, setRole] = useState('student')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const [certData, setCertData] = useState(null)

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      const uid = authData?.user?.id

      let userRole = 'student'
      if (uid) {
        const { data: prof } = await supabase.from('profiles').select('role').eq('id', uid).maybeSingle()
        if (prof?.role) {
          userRole = prof.role
          setRole(prof.role)
        }
      }

      let query = supabase.from('attempts').select('*')
      if (userRole === 'student' && uid) {
        query = query.eq('student_id', uid)
      }

      const { data: attData, error: attErr } = await query
      if (attErr) {
        setErr(attErr.message)
        setLoading(false)
        return
      }

      const sorted = (attData || []).sort((a, b) => {
        const da = new Date(a.created_at || a.submitted_at || 0).getTime()
        const db = new Date(b.created_at || b.submitted_at || 0).getTime()
        return db - da
      })
      setAttempts(sorted)

      const [{ data: qData }, { data: pData }] = await Promise.all([
        supabase.from('quizzes').select('id, title'),
        supabase.from('profiles').select('id, full_name, name, email')
      ])

      const qMap = {}
      for (const q of qData || []) qMap[q.id] = q.title
      setQuizzesMap(qMap)

      const sMap = {}
      for (const p of pData || []) sMap[p.id] = p.full_name || p.name || p.email || 'Student'
      setStudentsMap(sMap)

      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="center-note">Loading results...</div>

  return (
    <>
      <h2>Results ({attempts.length})</h2>
      {err && <div className="notice error" style={{ marginBottom: '1rem' }}>{err}</div>}
      {attempts.length === 0 ? (
        <div className="card">
          <p>No attempts yet. Read notes or start a quiz.</p>
          <div className="actions">
            <Link className="btn ghost sm" to="/notes">Browse Notes</Link>
            <Link className="btn sm" to="/quizzes">Start a Quiz</Link>
          </div>
        </div>
      ) : (
        attempts.map((a) => {
          const pct = a.total > 0 ? Math.round((a.score / a.total) * 100) : 0
          const dateStr = a.created_at || a.submitted_at
            ? new Date(a.created_at || a.submitted_at).toLocaleString()
            : ''
          const quizTitle = quizzesMap[a.quiz_id] || 'Quiz'
          const studentName = studentsMap[a.student_id] || 'Registered Student'
          return (
            <div className="card row-between" key={a.id} style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <b>{quizTitle}</b>
                <small style={{ display: 'block', marginTop: '0.2rem' }}>
                  {role !== 'student' ? `${studentName} · ` : ''}
                  {pct}% {dateStr ? `· ${dateStr}` : ''}
                </small>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <b style={{ color: pct >= 50 ? '#0f5132' : '#dc2626' }}>
                  {a.score}/{a.total}
                </b>
                {pct >= 70 && (
                  <button
                    type="button"
                    className="btn sm"
                    style={{ backgroundColor: '#1d4ed8' }}
                    onClick={() => setCertData({ studentName, courseTitle: quizTitle, scorePercent: pct })}
                  >
                    Certificate
                  </button>
                )}
                <Link className="btn ghost sm" to={`/quizzes/${a.quiz_id}`}>
                  Retake
                </Link>
              </div>
            </div>
          )
        })
      )}

      {certData && (
        <CertificateModal
          studentName={certData.studentName}
          courseTitle={certData.courseTitle}
          scorePercent={certData.scorePercent}
          onClose={() => setCertData(null)}
        />
      )}
    </>
  )
}
