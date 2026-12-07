import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth.jsx'

const roleLabel = { admin: 'Msimamizi', teacher: 'Mwalimu', student: 'Mwanafunzi' }

export default function Layout() {
  const { profile, isStaff, signOut } = useAuth()

  const links = [
    { to: '/', label: 'Nyumbani', end: true },
    ...(isStaff ? [{ to: '/students', label: 'Wanafunzi' }, { to: '/classes', label: 'Madarasa' }] : []),
    { to: '/notes', label: 'Notes' },
    { to: '/quizzes', label: 'Quiz' },
    { to: '/results', label: 'Matokeo' },
    { to: '/profile', label: 'Wasifu' },
  ]

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <img src="/icons/icon.svg" alt="" width="28" height="28" />
          <span>Elimu</span>
        </div>
        <div className="who">
          <span>{profile.full_name || profile.email}</span>
          <small>{roleLabel[profile.role]}</small>
        </div>
        <button className="btn ghost sm" onClick={signOut}>Toka</button>
      </header>

      <nav className="sidenav" aria-label="Menyu kuu">
        {links.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>
        ))}
      </nav>

      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
