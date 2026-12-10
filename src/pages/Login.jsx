import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Login() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const [mode, setMode] = useState('login') // 'login' | 'register' | 'forgot'
  const [switchingView, setSwitchingView] = useState(true)
  const [loaderLabel, setLoaderLabel] = useState('Loading Elimu Learning Portal...')
  const [fullName, setFullName] = useState('')
  const [regNo, setRegNo] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    if (session) navigate('/', { replace: true })
  }, [session, navigate])

  useEffect(() => {
    const timer = setTimeout(() => setSwitchingView(false), 1100)
    return () => clearTimeout(timer)
  }, [])

  function triggerPortalTransition(targetMode, text) {
    setMsg(null)
    setLoaderLabel(text)
    setSwitchingView(true)
    setTimeout(() => {
      setMode(targetMode)
      setSwitchingView(false)
    }, 1100)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setMsg(null)
    setLoading(true)

    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: window.location.origin + '/profile'
        })
        if (error) throw error
        setMsg({ type: 'ok', text: 'Password reset link sent! Check your email inbox.' })
        setLoading(false)
        return
      }

      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        })
        if (error) throw error
        navigate('/', { replace: true })
        return
      }

      // Register
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            registration_number: regNo.trim(),
            role: 'student'
          }
        }
      })
      if (error) throw error
      setMsg({
        type: 'ok',
        text: 'Account created! Check your email to verify, then log in.'
      })
      setMode('login')
    } catch (err) {
      setMsg({ type: 'error', text: err.message || 'Authentication failed.' })
    } finally {
      setLoading(false)
    }
  }

  if (switchingView) {
    return (
      <div
        className="auth-wrap"
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #063722 0%, #0f5132 55%, #146c43 100%)',
          padding: '1rem'
        }}
      >
        <style>{`
          @keyframes portalSpin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes portalProgress {
            0% { width: 12%; }
            60% { width: 78%; }
            100% { width: 100%; }
          }
        `}</style>
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.96)',
            backdropFilter: 'blur(14px)',
            borderRadius: '18px',
            padding: '2.25rem 2rem',
            width: '100%',
            maxWidth: '390px',
            textAlign: 'center',
            boxShadow: '0 20px 45px rgba(0, 0, 0, 0.25)'
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '68px',
              height: '68px',
              margin: '0 auto 1.1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: '50%',
                border: '4px solid #d1fae5',
                borderTopColor: '#0f5132',
                borderRightColor: '#d97706',
                animation: 'portalSpin 0.9s linear infinite'
              }}
            />
            <span style={{ fontSize: '1.75rem' }}>🎓</span>
          </div>

          <div style={{ fontSize: '0.78rem', fontWeight: 700, letterSpacing: '0.08em', color: '#0f5132', textTransform: 'uppercase' }}>
            Elimu E-Learning System
          </div>
          <h3 style={{ margin: '0.35rem 0 0.4rem', color: '#111827', fontSize: '1.15rem' }}>
            {loaderLabel}
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#6b7280', marginBottom: '1.1rem' }}>
            Please wait while we prepare your academic workspace...
          </p>

          <div style={{ width: '100%', height: '6px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, #0f5132, #d97706)',
                borderRadius: '999px',
                animation: 'portalProgress 1.1s ease-out forwards'
              }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="auth-wrap"
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #063722 0%, #0f5132 55%, #146c43 100%)',
        padding: '1rem'
      }}
    >
      <style>{`
        @keyframes handTapPulse {
          0%, 100% { transform: translateY(0) scale(1); }
          45% { transform: translateY(-7px) scale(1.12); }
          75% { transform: translateY(2px) scale(0.95); }
        }
      `}</style>

      <form
        className="card"
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: '420px',
          background: 'rgba(255, 255, 255, 0.96)',
          backdropFilter: 'blur(14px)',
          borderRadius: '18px',
          padding: '2rem',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.25)'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
          <div style={{ fontSize: '2rem', marginBottom: '0.25rem' }}>🎓</div>
          <h2 style={{ margin: 0, color: '#0f5132' }}>Elimu App</h2>
          <small style={{ color: '#6b7280' }}>
            {mode === 'login'
              ? 'Log in to your account'
              : mode === 'register'
                ? 'Student Registration Portal'
                : 'Reset your password'}
          </small>
        </div>

        {msg && (
          <div className={`notice ${msg.type}`} style={{ marginBottom: '1rem' }}>
            {msg.text}
          </div>
        )}

        {mode === 'register' && (
          <>
            <label>Full Name</label>
            <input
              type="text"
              placeholder="e.g. Nelson Novath"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />

            <label>Registration Number</label>
            <input
              type="text"
              placeholder="e.g. BCS-01-0045-2025"
              value={regNo}
              onChange={(e) => setRegNo(e.target.value)}
              required
            />
          </>
        )}

        <label>Email Address</label>
        <input
          type="email"
          placeholder="student@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        {mode !== 'forgot' && (
          <>
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </>
        )}

        <button className="btn" type="submit" disabled={loading} style={{ width: '100%', marginTop: '0.75rem' }}>
          {loading
            ? 'Please wait...'
            : mode === 'login'
              ? 'Log In'
              : mode === 'register'
                ? 'Create Account'
                : 'Send Reset Link'}
        </button>

        {mode === 'login' && (
          <div style={{ textAlign: 'center', marginTop: '0.75rem' }}>
            <button
              type="button"
              className="link-btn"
              onClick={() => triggerPortalTransition('forgot', 'Opening Password Recovery...')}
            >
              Forgot password?
            </button>
          </div>
        )}

        <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '1rem 0' }} />

        <div style={{ textAlign: 'center' }}>
          <button
            type="button"
            className="link-btn"
            style={{ fontWeight: 700, color: '#0f5132' }}
            onClick={() =>
              mode === 'login'
                ? triggerPortalTransition('register', 'Opening Student Registration...')
                : triggerPortalTransition('login', 'Returning to Login Portal...')
            }
          >
            {mode === 'login'
              ? "Don't have an account? Register here"
              : 'Already have an account? Back to Log in'}
          </button>

          {mode === 'login' && (
            <div style={{ marginTop: '0.55rem' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  padding: '0.32rem 0.8rem',
                  borderRadius: '999px',
                  background: '#ecfdf5',
                  border: '1px solid #a7f3d0',
                  color: '#0f5132',
                  fontSize: '0.84rem',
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
