import AnnouncementsBanner from '../components/AnnouncementsBanner'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function Dashboard() {
  const [profile, setProfile] = useState(null)
  const [stats, setStats] = useState({ students: 0, classes: 0, notes: 0, quizzes: 0, attempts: 0 })
  const [recentAttempts, setRecentAttempts] = useState([])
  const [quizzesMap, setQuizzesMap] = useState({})
  const [studentsMap, setStudentsMap] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      const uid = authData?.user?.id

      let prof = null
      if (uid) {
        const { data: p } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle()
        prof = p
        setProfile(p)
      }

      const isStudent = (prof?.role || 'student') === 'student'

      const [
        { data: allProfiles },
        { data: allClasses },
        { data: allNotes },
        { data: allQuizzes },
        { data: allAttempts }
      ] = await Promise.all([
        supabase.from('profiles').select('id, full_name, name, email, role'),
        supabase.from('classes').select('id, name'),
        supabase.from('notes').select('id, title'),
        supabase.from('quizzes').select('id, title, published'),
        isStudent && uid
          ? supabase.from('attempts').select('*').eq('student_id', uid)
          : supabase.from('attempts').select('*')
      ])

      const qMap = {}
      for (const q of allQuizzes || []) qMap[q.id] = q.title
      setQuizzesMap(qMap)

      const sMap = {}
      for (const p of allProfiles || []) sMap[p.id] = p.full_name || p.name || p.email || 'Student'
      setStudentsMap(sMap)

      const attemptsList = (allAttempts || []).sort((a, b) => {
        const da = new Date(a.created_at || a.submitted_at || 0).getTime()
        const db = new Date(b.created_at || b.submitted_at || 0).getTime()
        return db - da
      })

      setStats({
        students: (allProfiles || []).filter((p) => p.role === 'student').length,
        classes: (allClasses || []).length,
        notes: (allNotes || []).length,
        quizzes: (allQuizzes || []).length,
        attempts: attemptsList.length
      })

      setRecentAttempts(attemptsList.slice(0, 5))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <div className="center-note">Loading dashboard...</div>

  const displayName = profile?.full_name || profile?.name || 'User'
  const isStudent = (profile?.role || 'student') === 'student'

  return (
    <>
      <AnnouncementsBanner isAdmin={(profile?.role || '').toLowerCase() === 'admin'} />
      <h2>Welcome, {displayName}</h2>

      <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        {!isStudent && (
          <div className="card">
            <b style={{ fontSize: '1.5rem', color: '#0f5132' }}>{stats.students}</b>
            <small style={{ display: 'block' }}>Students</small>
          </div>
        )}
        {!isStudent && (
          <div className="card">
            <b style={{ fontSize: '1.5rem', color: '#0f5132' }}>{stats.classes}</b>
            <small style={{ display: 'block' }}>Classes</small>
          </div>
        )}
        <div className="card">
          <b style={{ fontSize: '1.5rem', color: '#0f5132' }}>{stats.notes}</b>
          <small style={{ display: 'block' }}>Notes</small>
        </div>
        <div className="card">
          <b style={{ fontSize: '1.5rem', color: '#0f5132' }}>{stats.quizzes}</b>
          <small style={{ display: 'block' }}>Quizzes</small>
        </div>
        <div className="card">
          <b style={{ fontSize: '1.5rem', color: '#0f5132' }}>{stats.attempts}</b>
          <small style={{ display: 'block' }}>Attempts</small>
        </div>
      </div>

      <div className="card">
        <div className="row-between" style={{ marginBottom: '0.75rem' }}>
          <b>Recent Results</b>
          <Link to="/results">View all</Link>
        </div>

        {recentAttempts.length === 0 ? (
          <p className="muted">No attempts yet. Read notes or start a quiz.</p>
        ) : (
          recentAttempts.map((a) => (
            <div className="row-between" key={a.id} style={{ padding: '0.5rem 0', borderTop: '1px solid #f1f5f9' }}>
              <div>
                <b>{quizzesMap[a.quiz_id] || 'Quiz'}</b>
                {!isStudent && (
                  <small style={{ display: 'block' }}>{studentsMap[a.student_id] || 'Student'}</small>
                )}
              </div>
              <b style={{ color: '#0f5132' }}>{a.score}/{a.total}</b>
            </div>
          ))
        )}
      </div>
    </>
  )
}


