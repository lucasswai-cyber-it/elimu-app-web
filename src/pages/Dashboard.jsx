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
      const count = (t, q) => q.then((r) => r.count ?? 0)
      if (isStaff) {
        const [students, classes, quizzes, attempts] = await Promise.all([
          count('p', supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'student')),
          count('c', supabase.from('classes').select('*', { count: 'exact', head: true })),
          count('q', supabase.from('quizzes').select('*', { count: 'exact', head: true })),
          count('a', supabase.from('attempts').select('*', { count: 'exact', head: true })),
        ])
        setStats([
          ['Wanafunzi', students], ['Madarasa', classes], ['Quiz', quizzes], ['Majaribio', attempts],
        ])
      } else {
        const [open, done] = await Promise.all([
          count('q', supabase.from('quizzes').select('*', { count: 'exact', head: true }).eq('published', true)),
          count('a', supabase.from('attempts').select('*', { count: 'exact', head: true }).eq('student_id', profile.id)),
        ])
        setStats([['Quiz zilizopo', open], ['Ulizofanya', done]])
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
      <h2>Karibu, {profile.full_name?.split(' ')[0] || 'rafiki'}</h2>
      <div className="stats">
        {(stats || []).map(([label, n]) => (
          <div className="stat" key={label}><b>{n}</b><span>{label}</span></div>
        ))}
      </div>

      <section className="card">
        <div className="row-between">
          <h3>Matokeo ya hivi karibuni</h3>
          <Link to="/results">Yote</Link>
        </div>
        {recent.length === 0 && <p className="muted">Bado hakuna majaribio. {!isStaff && <Link to="/quizzes">Anza quiz</Link>}</p>}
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
