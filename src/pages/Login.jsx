import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Login() {
  const { session, loading } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'register' | 'forgot'
  const [classes, setClasses] = useState([])
  const [form, setForm] = useState({
    email: '',
    password: '',
    full_name: '',
    reg_no: '',
    phone: '',
    class_id: '',
  })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.from('classes').select('id, name').order('name').then(({ data }) => {
      setClasses(data || [])
    })
  }, [])

  if (!loading && session) return <Navigate to="/" replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setMsg(null)
    setBusy(true)

    if (mode === 'forgot') {
      const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
        redirectTo: `${window.location.origin}/profile`,
      })
      setBusy(false)
      if (error) {
        setMsg({ type: 'error', text: error.message })
      } else {
        setMsg({
          type: 'ok',
          text: 'Password reset link sent! Please check your email inbox (and spam folder).',
        })
      }
      return
    }

    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      })
      if (error) setMsg({ type: 'error', text: 'Invalid email or password.' })
      setBusy(false)
      return
    }

    const { data, error } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
      options: {
        data: {
          full_name: form.full_name.trim(),
          reg_no: form.reg_no.trim() || null,
          phone: form.phone.trim() || null,
          class_id: form.class_id || null,
        },
      },
    })

    setBusy(false)
    if (error) {
      setMsg({ type: 'error', text: error.message })
    } else if (!data.session) {
      setMsg({
        type: 'ok',
        text: 'Account created! Check your email to verify, then log in.',
      })
      setMode('login')
    }
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={handleSubmit}>
        <img
          className="brand-logo"
          src="/icon.svg"
          alt="Elimu"
          style={{ width: '56px', height: '56px', margin: '0 auto 0.5rem', display: 'block' }}
        />
        <h1>Elimu</h1>
        <p className="muted">
          {mode === 'login'
            ? 'Log in to your account'
            : mode === 'register'
              ? 'Register as a student'
              : 'Reset your password'}
        </p>

        {mode === 'register' && (
          <>
            <label>
              Full Name
              <input
                required
                placeholder="e.g. John Doe"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </label>
            <label>
              Registration Number
              <input
                placeholder="e.g. BCS/2026/001 (optional)"
                value={form.reg_no}
                onChange={(e) => setForm({ ...form, reg_no: e.target.value })}
              />
            </label>
            <label>
              Phone Number
              <input
                placeholder="e.g. 0712 345 678 (optional)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>
            {classes.length > 0 && (
              <label>
                Class / Course
                <select value={form.class_id} onChange={(e) => setForm({ ...form, class_id: e.target.value })}>
                  <option value="">-- Select your class --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
            )}
          </>
        )}

        <label>
          Email
          <input
            type="email"
            required
            autoComplete="email"
            placeholder="student@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>

        {mode !== 'forgot' && (
          <label>
            Password
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </label>
        )}

        {msg && <div className={`notice ${msg.type}`}>{msg.text}</div>}

        <button className="btn full" disabled={busy}>
          {busy
            ? 'Please wait...'
            : mode === 'login'
              ? 'Log in'
              : mode === 'register'
                ? 'Register'
                : 'Send Reset Link'}
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.6rem', marginTop: '1rem' }}>
          {mode === 'login' && (
            <button
              type="button"
              className="link-btn"
              style={{ margin: 0 }}
              onClick={() => {
                setMode('forgot')
                setMsg(null)
              }}
            >
              Forgot password?
            </button>
          )}

          <button
            type="button"
            className="link-btn"
            style={{ margin: 0 }}
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setMsg(null)
            }}
          >
            {mode === 'login'
              ? "Don't have an account? Register here"
              : 'Already have an account? Back to Log in'}
          </button>
          {mode === 'login' && (
            <div style={{ marginTop: '0.5rem', textAlign: 'center' }}>
              <style>{`
                @keyframes handTapPulse {
                  0%, 100% { transform: translateY(0) scale(1); }
                  45% { transform: translateY(-7px) scale(1.12); }
                  75% { transform: translateY(2px) scale(0.95); }
                }
              `}</style>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '999px',
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  color: '#0f5132',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  animation: 'handTapPulse 1.1s ease-in-out infinite'
                }}
              >
                <span style={{ fontSize: '1.2rem' }}>👆</span> Tap above to create your account
              </span>
            </div>
          )}
          
        </div>
      </form>
    </div>
  )
}





