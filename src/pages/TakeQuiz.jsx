import { useEffect, useRef, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export default function TakeQuiz() {
  const { id } = useParams()
  const [quiz, setQuiz] = useState(null)
  const [qs, setQs] = useState([])
  const [answers, setAnswers] = useState({})
  const [step, setStep] = useState(0)
  const [result, setResult] = useState(null)
  const [left, setLeft] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submitted = useRef(false)

  useEffect(() => {
    async function load() {
      const { data: q } = await supabase.from('quizzes').select('*').eq('id', id).maybeSingle()
      const { data, error } = await supabase.rpc('get_quiz_questions', { p_quiz_id: id })
      if (error || !q) return setErr('Quiz haipatikani au huna ruhusa.')
      setQuiz(q)
      setQs(data || [])
      setLeft(q.duration_minutes * 60)
    }
    load()
  }, [id])

  const submit = useCallback(async () => {
    if (submitted.current) return
    submitted.current = true
    setBusy(true)
    const { data, error } = await supabase.rpc('submit_attempt', { p_quiz_id: id, p_answers: answers })
    setBusy(false)
    if (error) { submitted.current = false; return setErr(error.message) }
    setResult(data)
  }, [id, answers])

  // Kipima muda
  useEffect(() => {
    if (left === null || result) return
    if (left <= 0) { submit(); return }
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left, result, submit])

  if (err) return <div className="card"><div className="notice error">{err}</div><Link to="/quizzes">Rudi kwenye quiz</Link></div>
  if (!quiz) return <div className="center-note">Inapakia...</div>

  if (result) {
    const pct = Math.round((result.score / result.total) * 100)
    return (
      <div className="card result-card">
        <h2>{quiz.title}</h2>
        <div className={`big-score ${pct >= 50 ? 'pass' : 'fail'}`}>{result.score}<small>/{result.total}</small></div>
        <p>{pct}% — {pct >= 50 ? 'Hongera, umefaulu!' : 'Jaribu tena, utaweza.'}</p>
        <div className="actions center">
          <Link className="btn ghost" to="/quizzes">Quiz nyingine</Link>
          <Link className="btn" to="/results">Matokeo yangu</Link>
        </div>
      </div>
    )
  }

  if (qs.length === 0) return <div className="card"><p>Quiz hii bado haina maswali.</p><Link to="/quizzes">Rudi</Link></div>

  const q = qs[step]
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const answered = Object.keys(answers).length

  return (
    <div className="take">
      <div className="take-head">
        <div>
          <b>{quiz.title}</b>
          <small>Swali {step + 1} la {qs.length} · umejibu {answered}</small>
        </div>
        <span className={`timer ${left < 60 ? 'low' : ''}`}>{mm}:{ss}</span>
      </div>
      <div className="progress"><i style={{ width: `${((step + 1) / qs.length) * 100}%` }} /></div>

      <div className="card">
        <h3 className="q-text">{q.text}</h3>
        <div className="options">
          {q.options.map((o, i) => o && (
            <button
              key={i}
              type="button"
              className={`option ${answers[q.id] === i ? 'picked' : ''}`}
              onClick={() => setAnswers({ ...answers, [q.id]: i })}
            >
              <span className="letter">{LETTERS[i]}</span>{o}
            </button>
          ))}
        </div>
      </div>

      <div className="actions">
        <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Nyuma</button>
        <span className="spacer" />
        {step < qs.length - 1 ? (
          <button className="btn" onClick={() => setStep(step + 1)}>Endelea</button>
        ) : (
          <button className="btn" disabled={busy} onClick={() => {
            if (answered < qs.length && !confirm(`Hujajibu maswali ${qs.length - answered}. Wasilisha hivyo hivyo?`)) return
            submit()
          }}>{busy ? 'Inawasilisha...' : 'Wasilisha'}</button>
        )}
      </div>
    </div>
  )
}
