import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Login() {
  const { session } = useAuth()
  const [mode, setMode] = useState('login')
  const [classes, setClasses] = useState([])
  const [form, setForm] = useState({
    full_name: '',
    reg_no: '',
    phone: '',
    class_id: '',
    email: '',
    password: '',
  })
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase
      .from('classes')
      .select('id, name')
      .order('name')
      .then(({ data }) => setClasses(data || []))
  }, [])

  if (session) return <Navigate to="/" replace />
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: form.email.trim(),
        password: form.password,
      })
      if (error) setMsg({ type: 'error', text: 'Email au nenosiri si sahihi.' })
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password,
        options: {
          data: {
            full_name: form.full_name.trim(),
            reg_no: form.reg_no.trim(),
            phone: form.phone.trim(),
            class_id: form.class_id || null,
          },
        },
      })
      if (error) setMsg({ type: 'error', text: error.message })
      else if (!data.session) {
        setMsg({
          type: 'ok',
          text: 'Akaunti imeundwa! Angalia barua pepe yako kuthibitisha, kisha ingia.',
        })
      }
    }
    setBusy(false)
  }

  return (
    <div className="auth-wrap">
      <form className="card auth-card" onSubmit={submit}>
        <img src="/icons/icon.svg" alt="" width="56" height="56" />
        <h1>Elimu</h1>
        <p className="muted">
          {mode === 'login' ? 'Log in to your account' : 'Register as a student'}
        </p>

        {mode === 'register' && (
          <>
            <label>
              Full Name
              <input
                required
                placeholder="e.g. John Doe"
                value={form.full_name}
                onChange={set('full_name')}
                autoComplete="name"
              />
            </label>
            <label>
              Registration Number
              <input
                value={form.reg_no}
                onChange={set('reg_no')}
                placeholder="e.g. BCS/2026/001 (optional)"
              />
            </label>
            <label>
              Phone Number
              <input
                type="tel"
                value={form.phone}
                onChange={set('phone')}
                placeholder="e.g. 0712 345 678 (optional)"
                autoComplete="tel"
              />
            </label>
            {classes.length > 0 && (
              <label>
                Class / Course
                <select value={form.class_id} onChange={set('class_id')}>
                  <option value="">-- Select your class --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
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
            placeholder="jina@mfano.com"
            value={form.email}
            onChange={set('email')}
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            required
            minLength={6}
            placeholder="Angalau herufi 6"
            value={form.password}
            onChange={set('password')}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
        </label>

        {msg && <div className={`notice ${msg.type}`}>{msg.text}</div>}

        <button className="btn" disabled={busy}>
          {busy ? 'Subiri...' : mode === 'login' ? 'Log in' : 'Register'}
        </button>
        <button
          type="button"
          className="btn link"
          onClick={() => {
            setMode(mode === 'login' ? 'register' : 'login')
            setMsg(null)
          }}
        >
          {mode === 'login' ? 'Don't have an account? Register here' : 'Tayari una akaunti? Log in'}
        </button>
      </form>
    </div>
  )
}


