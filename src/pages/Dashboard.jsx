import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Dashboard() {
  const { profile, isStaff } = useAuth()
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])

  useEffect(() => {
    async function load() {
      const count = (q) => q.then((r) => r.count ?? 0)
      if (isStaff) {
        const [students, classes, notes, quizzes, attempts] = await Promise.all([
          count(supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student')),
          count(supabase.from('classes').select('*', { count: 'exact', head: true })),
          count(supabase.from('notes').select('*', { count: 'exact', head: true })),
          count(supabase.from('quizzes').select('*', { count: 'exact', head: true })),
          count(supabase.from('attempts').select('*', { count: 'exact', head: true })),
        ])
        setStats([
          ['Students', students], ['Classes', classes], ['Notes', notes], ['Quiz', quizzes], ['Attempts', attempts],
        ])
      } else {
        const [notesOpen, notesRead, open, done] = await Promise.all([
          count(supabase.from('notes').select('*', { count: 'exact', head: true }).eq('published', true)),
          count(supabase.from('note_reads').select('*', { count: 'exact', head: true }).eq('student_id', profile.id)),
          count(supabase.from('quizzes').select('*', { count: 'exact', head: true }).eq('published', true)),
          count(supabase.from('attempts').select('*', { count: 'exact', head: true }).eq('student_id', profile.id)),
        ])
        setStats([
          ['Available Notes', notesOpen], ['Notes Completed', notesRead], ['Available Quizzes', open], ['Quizzes Taken', done],
        ])
      }
      const { data } = await supabase
        .from('attempts')
        .select('id, score, total, created_at, quizzes(title), profiles(full_name)')
        .order('created_at', { ascending: false })
        .limit(5)
      setRecent(data || [])
    }
    load()
  }, [isStaff, profile.id])

  return (
    <>
      <h2>Welcome, {profile.full_name?.split(' ')[0] || 'rafiki'}</h2>
      <div className="stats">
        {(stats || []).map(([label, n]) => (
          <div className="stat" key={label}><b>{n}</b><span>{label}</span></div>
        ))}
      </div>

      <section className="card">
        <div className="row-between">
          <h3>Results ya hivi karibuni</h3>
          <Link to="/results">Yote</Link>
        </div>
        {recent.length === 0 && (
          <p className="muted">
            No attempts yet. {!isStaff && <><Link to="/notes">Read Notes</Link> or <Link to="/quizzes">Start quiz</Link></>}
          </p>
        )}
        <ul className="list">
          {recent.map((a) => (
            <li key={a.id}>
              <div>
                <b>{a.quizzes?.title}</b>
                {isStaff && <small>{a.profiles?.full_name}</small>}
              </div>
              <span className={`score ${a.score / a.total >= 0.5 ? 'pass' : 'fail'}`}>{a.score}/{a.total}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}




