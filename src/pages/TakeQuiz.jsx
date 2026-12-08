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
  const [review, setReview] = useState([])
  const [left, setLeft] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submitted = useRef(false)

  useEffect(() => {
    async function load() {
      const { data: q, error: qErr } = await supabase
        .from('quizzes')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (qErr || !q) {
        return setErr(qErr?.message || 'Quiz not found or access denied.')
      }

      setQuiz(q)

      const { data, error } = await supabase.rpc('get_quiz_questions', { p_quiz_id: id })
      if (error) {
        return setErr(error.message || 'Unable to load quiz questions.')
      }

      setQs(data || [])
      setLeft((q.duration_minutes || 15) * 60)
    }
    load()
  }, [id])

  const submit = useCallback(async () => {
    if (submitted.current) return
    submitted.current = true
    setBusy(true)
    const { data, error } = await supabase.rpc('submit_attempt', { p_quiz_id: id, p_answers: answers })
    if (error) {
      submitted.current = false
      setBusy(false)
      return setErr(error.message)
    }
    setResult(data)
    if (data?.attempt_id) {
      const { data: rev } = await supabase.rpc('get_attempt_review', { p_attempt_id: data.attempt_id })
      setReview(rev || [])
    }
    setBusy(false)
  }, [id, answers])

  useEffect(() => {
    if (left === null || result) return
    if (left <= 0) { submit(); return }
    const t = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(t)
  }, [left, result, submit])

  if (err) {
    return (
      <div className="card">
        <div className="notice error" style={{ marginBottom: '1rem' }}>{err}</div>
        <div className="actions">
          {quiz?.note_id && (
            <Link className="btn sm" to={`/notes/${quiz.note_id}`}>Read Linked Notes</Link>
          )}
          <Link className="btn ghost sm" to="/quizzes">Back to Quizzes</Link>
        </div>
      </div>
    )
  }

  if (!quiz) return <div className="center-note">Loading quiz...</div>

  if (result) {
    const pct = Math.round((result.score / result.total) * 100)
    return (
      <>
        <div className="card result-card">
          <h2>{quiz.title}</h2>
          <div className={`big-score ${pct >= 50 ? 'pass' : 'fail'}`}>{result.score}<small>/{result.total}</small></div>
          <p>{pct}% — {pct >= 50 ? 'Congratulations, you passed!' : 'Keep practicing and try again.'}</p>
          <div className="actions center">
            <Link className="btn ghost" to="/quizzes">Other Quizzes</Link>
            <Link className="btn" to="/results">My Results</Link>
          </div>
        </div>

        {review.length > 0 && (
          <>
            <h3>Question Review</h3>
            {review.map((item, idx) => {
              const isRight = item.selected_index === item.correct_index
              return (
                <div className="card" key={item.question_id}>
                  <div className="row-between">
                    <b>Question {idx + 1}: {item.text}</b>
                    <span className={`tag ${isRight ? '' : 'alt'}`}>
                      {isRight ? 'Correct' : item.selected_index == null ? 'Unanswered' : 'Incorrect'}
                    </span>
                  </div>
                  <div className="options">
                    {item.options.map((o, i) => o && (
                      <div
                        key={i}
                        className={`option ${i === item.correct_index ? 'picked' : ''}`}
                        style={
                          i === item.selected_index && !isRight
                            ? { borderColor: '#dc2626', background: '#fef2f2' }
                            : undefined
                        }
                      >
                        <span className="letter">{LETTERS[i]}</span>
                        <span>{o}</span>
                        {i === item.correct_index && <small style={{ marginLeft: 'auto', fontWeight: 600 }}>✓ Correct</small>}
                        {i === item.selected_index && !isRight && <small style={{ marginLeft: 'auto', color: '#dc2626' }}>✗ Your choice</small>}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </>
        )}
      </>
    )
  }

  if (qs.length === 0) return <div className="card"><p>This quiz has no questions yet.</p><Link to="/quizzes">Back to Quizzes</Link></div>

  const q = qs[step]
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const answered = Object.keys(answers).length

  return (
    <div className="take">
      <div className="take-head">
        <div>
          <b>{quiz.title}</b>
          <small>Question {step + 1} of {qs.length} · answered {answered}</small>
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
        <button className="btn ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Previous</button>
        <span className="spacer" />
        {step < qs.length - 1 ? (
          <button className="btn" onClick={() => setStep(step + 1)}>Next</button>
        ) : (
          <button className="btn" disabled={busy} onClick={() => {
            if (answered < qs.length && !confirm(`You have ${qs.length - answered} unanswered questions. Submit anyway?`)) return
            submit()
          }}>{busy ? 'Submitting...' : 'Submit'}</button>
        )}
      </div>
    </div>
  )
}


