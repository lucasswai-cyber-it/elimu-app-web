import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Login() {
  const navigate = useNavigate()
  const { session } = useAuth()
  const [mode, setMode] = useState('login')
  const [switchingView, setSwitchingView] = useState(true)
  const [loaderLabel, setLoaderLabel] = useState('Loading Elimu E-Learning Portal...')
  const [fullName, setFullName] = useState('')
  const [regNo, setRegNo] = useState('')
  const [email, setEmail] = useState(() => localStorage.getItem('elimu_saved_email') || '')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('elimu_saved_email')))
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    if (session) navigate('/', { replace: true })
  }, [session, navigate])

  useEffect(() => {
    const timer = setTimeout(() => setSwitchingView(false), 1400)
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
        if (rememberMe) {
          localStorage.setItem('elimu_saved_email', email.trim())
        } else {
          localStorage.removeItem('elimu_saved_email')
        }
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        })
        if (error) throw error
        navigate('/', { replace: true })
        return
      }

      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            registration_number: regNo.trim(),
            reg_no: regNo.trim(),
            role: 'student'
          }
        }
      })
      if (error) throw error
      setMsg({ type: 'ok', text: 'Account created! Check your email to verify, then log in.' })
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
          minHeight: '100dvh',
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
            0% { width: 10%; }
            60% { width: 78%; }
            100% { width: 100%; }
          }
        `}</style>
        <div
          style={{
            background: '#ffffff',
            borderRadius: '18px',
            padding: '2rem 1.5rem',
            width: '100%',
            maxWidth: '370px',
            textAlign: 'center',
            boxShadow: '0 20px 45px rgba(0, 0, 0, 0.25)'
          }}
        >
          <div style={{ position: 'relative', width: '64px', height: '64px', margin: '0 auto 0.9rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
            <span style={{ fontSize: '1.7rem' }}>🎓</span>
          </div>

          <div style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.08em', color: '#0f5132', textTransform: 'uppercase' }}>
            Elimu E-Learning Platform
          </div>
          <h3 style={{ margin: '0.35rem 0', color: '#111827', fontSize: '1.08rem' }}>{loaderLabel}</h3>
          <p style={{ fontSize: '0.83rem', color: '#6b7280', marginBottom: '1rem' }}>
            Please wait while we prepare your academic workspace...
          </p>

          <div style={{ width: '100%', height: '6px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                background: 'linear-gradient(90deg, #0f5132, #d97706)',
                borderRadius: '999px',
                animation: 'portalProgress 1.3s ease-out forwards'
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
        minHeight: '100dvh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #063722 0%, #0f5132 55%, #146c43 100%)',
        padding: '1rem'
      }}
    >
      <style>{`
        @keyframes pointBounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .clean-text-btn {
          background: none !important;
          border: none !important;
          outline: none !important;
          box-shadow: none !important;
          padding: 0.25rem 0.4rem;
          cursor: pointer;
          font-family: inherit;
        }
        .clean-text-btn:hover {
          text-decoration: underline;
        }
        .register-box-btn {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.45rem;
          padding: 0.68rem 0.9rem;
          border-radius: 10px;
          border: 1.5px solid #0f5132 !important;
          background: #ecfdf5 !important;
          color: #0f5132 !important;
          font-weight: 700;
          font-size: 0.92rem;
          cursor: pointer;
          box-shadow: 0 2px 6px rgba(15, 81, 50, 0.12);
          transition: background 0.2s ease, transform 0.15s ease;
        }
        .register-box-btn:hover {
          background: #d1fae5 !important;
        }
      `}</style>

      <form
        className="card"
        onSubmit={handleSubmit}
        style={{
          width: '100%',
          maxWidth: '400px',
          background: '#ffffff',
          borderRadius: '18px',
          padding: '1.5rem 1.4rem',
          margin: 'auto',
          boxShadow: '0 20px 45px rgba(0, 0, 0, 0.25)'
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '0.85rem' }}>
          <div style={{ fontSize: '1.8rem', lineHeight: 1.1 }}>🎓</div>
          <h2 style={{ margin: '0.2rem 0', color: '#0f5132', fontSize: '1.35rem' }}>Elimu App</h2>
          <small style={{ color: '#6b7280' }}>
            {mode === 'login' ? 'Log in to your account' : mode === 'register' ? 'Student Registration Portal' : 'Reset your password'}
          </small>
        </div>

        {msg && <div className={`notice ${msg.type}`} style={{ marginBottom: '0.75rem' }}>{msg.text}</div>}

        {mode === 'register' && (
          <>
            <label>Full Name</label>
            <input type="text" placeholder="e.g. Nelson Novath" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            <label>Registration Number</label>
            <input type="text" placeholder="e.g. BCS-01-0045-2025" value={regNo} onChange={(e) => setRegNo(e.target.value)} required />
          </>
        )}

        <label>Email Address</label>
        <input type="email" placeholder="student@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />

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

        {mode === 'login' && (
          <div style={{ marginTop: '0.45rem', marginBottom: '0.2rem', fontSize: '0.86rem' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', margin: 0, cursor: 'pointer', color: '#374151', fontWeight: 500 }}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ width: 'auto', margin: 0 }}
              />
              <span>Remember me</span>
            </label>
          </div>
        )}

        <button className="btn" type="submit" disabled={loading} style={{ width: '100%', marginTop: '0.65rem' }}>
          {loading ? 'Please wait...' : mode === 'login' ? 'Log In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
        </button>

        {mode === 'login' && (
          <div style={{ textAlign: 'center', margin: '0.65rem 0' }}>
            <button
              type="button"
              className="clean-text-btn"
              style={{ color: '#0f5132', fontWeight: 600, fontSize: '0.88rem' }}
              onClick={() => triggerPortalTransition('forgot', 'Opening Password Recovery...')}
            >
              Forgot password?
            </button>
          </div>
        )}

        <div style={{ marginTop: mode === 'login' ? '0.2rem' : '0.85rem', paddingTop: '0.65rem', borderTop: '1px solid #e5e7eb' }}>
          {mode === 'login' ? (
            <button
              type="button"
              className="register-box-btn"
              onClick={() => triggerPortalTransition('register', 'Opening Student Registration...')}
            >
              <span style={{ display: 'inline-block', fontSize: '1.15rem', animation: 'pointBounce 0.9s ease-in-out infinite' }}>
                👆
              </span>
              <span>Don't have an account? Register here</span>
            </button>
          ) : (
            <button
              type="button"
              className="register-box-btn"
              onClick={() => triggerPortalTransition('login', 'Returning to Login Portal...')}
            >
              <span>← Already have an account? Back to Log in</span>
            </button>
          )}
        </div>
      </form>
    </div>
  )
}

