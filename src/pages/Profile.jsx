import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

export default function Profile() {
  const { profile, refreshProfile } = useAuth()
  const [f, setF] = useState({ full_name: profile.full_name || '', phone: profile.phone || '', reg_no: profile.reg_no || '' })
  const [myClasses, setMyClasses] = useState([])
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState(null)

  useEffect(() => {
    supabase
      .from('enrollments')
      .select('classes(id, name)')
      .eq('student_id', profile.id)
      .then(({ data }) => setMyClasses((data || []).map((r) => r.classes).filter(Boolean)))
  }, [profile.id])

  async function save(e) {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update(f).eq('id', profile.id)
    if (error) return setMsg({ type: 'error', text: error.message })
    await refreshProfile()
    setMsg({ type: 'ok', text: 'Taarifa zimehifadhiwa.' })
  }

  async function changePw(e) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password: pw })
    setMsg(error ? { type: 'error', text: error.message } : { type: 'ok', text: 'Nenosiri limebadilishwa.' })
    setPw('')
  }

  return (
    <>
      <h2>Wasifu wangu</h2>
      {myClasses.length > 0 && (
        <div className="card">
          <b>Madarasa yangu: </b>
          <span className="tags">
            {myClasses.map((c) => <span className="tag" key={c.id}>{c.name}</span>)}
          </span>
        </div>
      )}

      <form className="card" onSubmit={save}>
        <label>Barua pepe<input value={profile.email || ''} disabled /></label>
        <label>Jina kamili<input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></label>
        <label>Namba ya usajili<input value={f.reg_no} onChange={(e) => setF({ ...f, reg_no: e.target.value })} /></label>
        <label>Simu<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        <div className="actions"><span className="spacer" /><button className="btn">Hifadhi</button></div>
      </form>

      <form className="card" onSubmit={changePw}>
        <h3>Badilisha nenosiri</h3>
        <label>Nenosiri jipya<input type="password" minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></label>
        <div className="actions"><span className="spacer" /><button className="btn">Badilisha</button></div>
      </form>
      {msg && <div className={`notice ${msg.type}`}>{msg.text}</div>}
    </>
  )
}
