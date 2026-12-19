import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from './auth.jsx'
import { isConfigured, supabase } from './supabaseClient'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Students from './pages/Students.jsx'
import Classes from './pages/Classes.jsx'
import Notes from './pages/Notes.jsx'
import NoteEditor from './pages/NoteEditor.jsx'
import ReadNote from './pages/ReadNote.jsx'
import Quizzes from './pages/Quizzes.jsx'
import QuizEditor from './pages/QuizEditor.jsx'
import TakeQuiz from './pages/TakeQuiz.jsx'
import Results from './pages/Results.jsx'
import Profile from './pages/Profile.jsx'

function NotConfigured() {
  return (
    <div className="auth-wrap">
      <div className="card">
        <h2>Supabase Not Configured</h2>
        <p>
          Create a <code>.env</code> file in the project root (copy from <code>.env.example</code>), add{' '}
          <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then restart{' '}
          <code>npm run dev</code>.
        </p>
      </div>
    </div>
  )
}

function Protected({ children, staffOnly }) {
  const { session, profile, profileError, loading, isStaff, refreshProfile, signOut } = useAuth()
  if (loading) return <div className="center-note">Loading...</div>
  if (!session) return <Navigate to="/login" replace />
  if (!profile) {
    return (
      <div className="auth-wrap">
        <div className="card">
          <h3>Profile Not Loaded</h3>
          <p>{profileError || 'Your account profile was not found yet.'}</p>
          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
            <button className="btn" type="button" onClick={() => void refreshProfile()}>
              Retry
            </button>
            <button className="btn" type="button" onClick={() => void signOut()}>
              Sign Out
            </button>
          </div>
        </div>
      </div>
    )
  }
  if (staffOnly && !isStaff) return <Navigate to="/" replace />
  return children
}

export default function App() {
  const navigate = useNavigate()

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') navigate('/profile')
    })
    return () => sub.subscription.unsubscribe()
  }, [navigate])

  if (!isConfigured) return <NotConfigured />
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Protected><Layout /></Protected>}>
        <Route index element={<Dashboard />} />
        <Route path="students" element={<Protected staffOnly><Students /></Protected>} />
        <Route path="classes" element={<Protected staffOnly><Classes /></Protected>} />
        <Route path="notes" element={<Notes />} />
        <Route path="notes/:id" element={<ReadNote />} />
        <Route path="notes/:id/edit" element={<Protected staffOnly><NoteEditor /></Protected>} />
        <Route path="quizzes" element={<Quizzes />} />
        <Route path="quizzes/:id" element={<TakeQuiz />} />
        <Route path="quizzes/:id/edit" element={<Protected staffOnly><QuizEditor /></Protected>} />
        <Route path="quizzes/:id/take" element={<TakeQuiz />} />
        <Route path="results" element={<Results />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}






