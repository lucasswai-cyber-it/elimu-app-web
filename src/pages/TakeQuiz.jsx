import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

export default function TakeQuiz() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [uid, setUid] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      setUid(authData?.user?.id || null)

      const { data: qData, error: qErr } = await supabase
        .from('quizzes')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (qErr || !qData) {
        setErr(qErr?.message || 'Quiz not found.')
        setLoading(false)
        return
      }
      setQuiz(qData)

      const { data: qsData, error: qsErr } = await supabase
        .from('questions')
        .select('*')
        .eq('quiz_id', id)

      if (qsErr) {
        setErr('Error loading questions: ' + qsErr.message)
        setLoading(false)
        return
      }

      const sorted = (qsData || []).sort((a, b) => (a.order_index ?? a.position ?? 0) - (b.order_index ?? b.position ?? 0))
      setQuestions(sorted)
      setLoading(false)
    }
    load()
  }, [id])

  function getOptions(q) {
    if (Array.isArray(q.options)) return q.options
    if (typeof q.options === 'string') {
      try {
        const parsed = JSON.parse(q.options)
        if (Array.isArray(parsed)) return parsed
      } catch {}
    }
    const letters = [q.option_a, q.option_b, q.option_c, q.option_d].filter((v) => v !== undefined && v !== null && v !== '')
    return letters
  }

  function isCorrect(q, chosenIdx, opts) {
    const correct = q.correct_answer ?? q.answer ?? q.correct_option ?? q.correct_index
    if (correct === undefined || correct === null) return false
    if (typeof correct === 'number') return chosenIdx === correct
    const cStr = String(correct).trim()
    if (/^[0-9]+$/.test(cStr)) return chosenIdx === Number(cStr)
    const letterMap = { a: 0, b: 1, c: 2, d: 3 }
    if (cStr.toLowerCase() in letterMap) return chosenIdx === letterMap[cStr.toLowerCase()]
    return opts[chosenIdx] && String(opts[chosenIdx]).trim().toLowerCase() === cStr.toLowerCase()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    setErr('')

    let score = 0
    questions.forEach((q, idx) => {
      const opts = getOptions(q)
      const chosen = answers[q.id ?? idx]
      if (chosen !== undefined && isCorrect(q, chosen, opts)) {
        score += 1
      }
    })

    const total = questions.length

    if (uid) {
      const { error: insErr } = await supabase.from('attempts').insert({
        quiz_id: id,
        student_id: uid,
        score,
        total
      })
      if (insErr) {
        setSubmitting(false)
        return setErr('Failed to save score: ' + insErr.message)
      }
    }

    setResult({ score, total })
    setSubmitting(false)
  }

  if (loading) return <div className="center-note">Loading quiz...</div>

  if (err && !quiz) {
    return (
      <div className="card">
        <div className="notice error">{err}</div>
        <Link className="btn ghost sm" to="/quizzes" style={{ marginTop: '1rem' }}>← Back to Quizzes</Link>
      </div>
    )
  }

  if (result) {
    const pct = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0
    return (
      <div className="card">
        <h2>{quiz.title} — Completed</h2>
        <p style={{ fontSize: '1.25rem', margin: '1rem 0' }}>
          Your Score: <b style={{ color: pct >= 50 ? '#0f5132' : '#dc2626' }}>{result.score}/{result.total} ({pct}%)</b>
        </p>
        <div className="actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              setAnswers({})
              setResult(null)
            }}
          >
            Retake Quiz
          </button>
          <button type="button" className="btn" onClick={() => navigate('/results')}>
            View Results
          </button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="row-between" style={{ marginBottom: '1rem' }}>
        <h2>{quiz.title}</h2>
        <Link className="btn ghost sm" to="/quizzes">← Back</Link>
      </div>

      {err && <div className="notice error" style={{ marginBottom: '1rem' }}>{err}</div>}

      {questions.length === 0 ? (
        <div className="card"><p>This quiz has no questions yet.</p></div>
      ) : (
        <>
          {questions.map((q, idx) => {
            const qKey = q.id ?? idx
            const opts = getOptions(q)
            const prompt =
              q.question_text ||
              q.question ||
              q.body ||
              q.text ||
              q.title ||
              q.content ||
              q.statement ||
              q.prompt ||
              Object.entries(q).find(
                ([k, v]) =>
                  typeof v === 'string' &&
                  v.trim().length > 3 &&
                  !['id', 'quiz_id', 'correct_answer', 'answer', 'correct_option', 'created_at', 'updated_at', 'option_a', 'option_b', 'option_c', 'option_d'].includes(k)
              )?.[1] ||
              `Question ${idx + 1}`

            return (
              <div className="card" key={qKey}>
                <p><b>{idx + 1}. {prompt}</b></p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.75rem' }}>
                  {opts.map((opt, oIdx) => (
                    <label
                      key={oIdx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.6rem',
                        padding: '0.6rem 0.75rem',
                        borderRadius: '8px',
                        border: answers[qKey] === oIdx ? '1.5px solid #0f5132' : '1px solid #e5e7eb',
                        background: answers[qKey] === oIdx ? '#ecfdf5' : '#fff',
                        cursor: 'pointer'
                      }}
                    >
                      <input
                        type="radio"
                        name={`q-${qKey}`}
                        checked={answers[qKey] === oIdx}
                        onChange={() => setAnswers((prev) => ({ ...prev, [qKey]: oIdx }))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            )
          })}

          <div className="actions" style={{ marginTop: '1rem' }}>
            <button type="submit" className="btn" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          </div>
        </>
      )}
    </form>
  )
}

