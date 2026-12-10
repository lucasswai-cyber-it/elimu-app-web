import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

const QUIZ_DURATION_SECONDS = 5 * 60
const MAX_ATTEMPTS = 2

export default function TakeQuiz() {
  const params = useParams()
  const quizId = params.id || params.quizId || Object.values(params)[0]
  const [quiz, setQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [uid, setUid] = useState(null)
  const [pastAttempts, setPastAttempts] = useState([])
  const [started, setStarted] = useState(false)
  const [timeLeft, setTimeLeft] = useState(QUIZ_DURATION_SECONDS)
  const [result, setResult] = useState(null)
  const [saving, setSaving] = useState(false)
  const [errorMsg, setErrorMsg] = useState(null)
  const [loading, setLoading] = useState(true)
  const submittedRef = useRef(false)

  useEffect(() => {
    async function load() {
      setLoading(true)
      setErrorMsg(null)
      const { data: authData } = await supabase.auth.getUser()
      const userId = authData?.user?.id || null
      setUid(userId)

      if (!quizId) {
        setLoading(false)
        return
      }

      const { data: qz, error: qzErr } = await supabase
        .from('quizzes')
        .select('*')
        .eq('id', quizId)
        .maybeSingle()

      if (qzErr || !qz) {
        setErrorMsg(qzErr?.message || 'Quiz not found.')
        setLoading(false)
        return
      }
      setQuiz(qz)

      const { data: qs, error: qsErr } = await supabase
        .from('questions')
        .select('*')
        .eq('quiz_id', quizId)

      if (qsErr) {
        setErrorMsg('Could not load questions: ' + qsErr.message)
      }
      const sortedQs = (qs || []).sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
      setQuestions(sortedQs)

      if (userId) {
        const { data: att } = await supabase
          .from('attempts')
          .select('*')
          .eq('quiz_id', quizId)
          .eq('student_id', userId)
          .order('created_at', { ascending: false })
        setPastAttempts(att || [])
      }

      setLoading(false)
    }
    load()
  }, [quizId])

  useEffect(() => {
    if (!started || result) return
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          if (!submittedRef.current) {
            handleSubmit(null, true)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [started, result])

  function startAttempt() {
    if (pastAttempts.length >= MAX_ATTEMPTS) return
    submittedRef.current = false
    setAnswers({})
    setResult(null)
    setTimeLeft(QUIZ_DURATION_SECONDS)
    setStarted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(e, autoSubmitted = false) {
    if (e) e.preventDefault()
    if (submittedRef.current || saving) return
    submittedRef.current = true
    setSaving(true)

    let score = 0
    const breakdown = questions.map((q, idx) => {
      const chosen = answers[q.id] ?? ''
      const correct = q.correct_answer ?? q.answer ?? ''
      const isCorrect = String(chosen).trim().toLowerCase() === String(correct).trim().toLowerCase()
      if (isCorrect) score += 1
      return {
        number: idx + 1,
        question: q.question_text || q.prompt || q.question || '',
        chosen: chosen || 'Not answered',
        correct,
        isCorrect
      }
    })

    const total = questions.length
    const percent = total > 0 ? Math.round((score / total) * 100) : 0

    if (uid && quiz) {
      await supabase.from('attempts').insert({
        quiz_id: quiz.id,
        student_id: uid,
        score,
        total,
        answers
      })
    }

    const summary = {
      score,
      total,
      percent,
      autoSubmitted,
      breakdown,
      attemptNumber: pastAttempts.length + 1
    }
    setResult(summary)
    setPastAttempts((prev) => [{ id: Date.now(), score, total, created_at: new Date().toISOString() }, ...prev])
    setStarted(false)
    setSaving(false)
  }

  function downloadReviewSheet() {
    if (!result || !quiz) return
    const lines = [
      `ELIMU APP - QUIZ REVIEW SHEET`,
      `Quiz: ${quiz.title}`,
      `Attempt: ${result.attemptNumber} of ${MAX_ATTEMPTS}`,
      `Score: ${result.score} / ${result.total} (${result.percent}%)`,
      `Date: ${new Date().toLocaleString()}`,
      `--------------------------------------------------`,
      ...result.breakdown.map(
        (b) =>
          `Q${b.number}: ${b.question}\nYour Answer: ${b.chosen}\nCorrect Answer: ${b.correct}\nStatus: ${b.isCorrect ? 'CORRECT' : 'INCORRECT'}\n`
      )
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${(quiz.title || 'quiz').replace(/\s+/g, '_')}_review.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (loading) return <div className="center-note">Loading quiz...</div>
  if (!quiz) {
    return (
      <div className="card">
        <p>{errorMsg || 'Quiz not found.'}</p>
        <Link className="btn ghost sm" to="/quizzes">← Back to Quizzes</Link>
      </div>
    )
  }

  const attemptsUsed = pastAttempts.length
  const attemptsRemaining = Math.max(0, MAX_ATTEMPTS - attemptsUsed)
  const mins = String(Math.floor(timeLeft / 60)).padStart(2, '0')
  const secs = String(timeLeft % 60).padStart(2, '0')

  if (result) {
    return (
      <div className="card" style={{ maxWidth: '800px', margin: '0 auto' }}>
        <div className="row-between" style={{ marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
          <h2 style={{ margin: 0, color: '#0f5132' }}>Quiz Results: {quiz.title}</h2>
          <Link className="btn ghost sm" to="/quizzes">← All Quizzes</Link>
        </div>

        {result.autoSubmitted && (
          <div className="notice warn" style={{ marginBottom: '0.75rem' }}>
            Time expired (05:00). Your quiz was submitted automatically.
          </div>
        )}

        <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
          <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0f5132' }}>
            Score: {result.score} / {result.total} ({result.percent}%)
          </div>
          <small style={{ color: '#374151' }}>
            Attempts used: {attemptsUsed} of {MAX_ATTEMPTS} ({attemptsRemaining} remaining)
          </small>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
          <button type="button" className="btn ghost sm" onClick={downloadReviewSheet}>
            ⬇ Download Review (.txt)
          </button>
          <button type="button" className="btn ghost sm" onClick={() => window.print()}>
            🖨 Print / Save PDF
          </button>
          {attemptsRemaining > 0 && (
            <button type="button" className="btn sm" onClick={startAttempt}>
              Re-attempt Quiz ({attemptsRemaining} left)
            </button>
          )}
        </div>

        <h3 style={{ marginBottom: '0.75rem' }}>Question-by-Question Review</h3>
        <div style={{ display: 'grid', gap: '0.75rem' }}>
          {result.breakdown.map((b) => (
            <div
              key={b.number}
              style={{
                padding: '0.85rem',
                borderRadius: '10px',
                border: b.isCorrect ? '1px solid #a7f3d0' : '1px solid #fecaca',
                background: b.isCorrect ? '#f0fdf4' : '#fef2f2'
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: '0.35rem' }}>
                {b.number}. {b.question}
              </div>
              <div style={{ fontSize: '0.9rem' }}>
                Your Answer: <strong>{b.chosen}</strong> {b.isCorrect ? '✅' : '❌'}
              </div>
              {!b.isCorrect && (
                <div style={{ fontSize: '0.9rem', color: '#0f5132', marginTop: '0.2rem' }}>
                  Correct Answer: <strong>{b.correct}</strong>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!started) {
    return (
      <div className="card" style={{ maxWidth: '640px', margin: '0 auto' }}>
        <div className="row-between" style={{ marginBottom: '0.75rem' }}>
          <span className="tag" style={{ background: '#ecfdf5', color: '#0f5132', fontWeight: 700 }}>
            Quiz Overview
          </span>
          <Link className="btn ghost sm" to="/quizzes">← Back to Quizzes</Link>
        </div>

        <h2 style={{ marginBottom: '0.4rem' }}>{quiz.title}</h2>
        {quiz.description && <p style={{ color: '#4b5563', marginBottom: '1rem' }}>{quiz.description}</p>}

        {errorMsg && <div className="notice error" style={{ marginBottom: '0.75rem' }}>{errorMsg}</div>}

        <div style={{ background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '12px', padding: '1rem', marginBottom: '1rem' }}>
          <p style={{ margin: '0.25rem 0' }}><strong>Questions:</strong> {questions.length}</p>
          <p style={{ margin: '0.25rem 0' }}><strong>Time Limit:</strong> 5 Minutes (05:00)</p>
          <p style={{ margin: '0.25rem 0' }}><strong>Attempts Allowed:</strong> {MAX_ATTEMPTS} maximum</p>
          <p style={{ margin: '0.25rem 0' }}><strong>Attempts Used:</strong> {attemptsUsed} of {MAX_ATTEMPTS}</p>
        </div>

        {questions.length === 0 ? (
          <div className="notice warn">No questions have been added to this quiz yet.</div>
        ) : attemptsRemaining > 0 ? (
          <button type="button" className="btn" style={{ width: '100%' }} onClick={startAttempt}>
            Start Attempt ({attemptsRemaining} {attemptsRemaining === 1 ? 'attempt' : 'attempts'} left)
          </button>
        ) : (
          <div className="notice error">
            Maximum attempts reached ({MAX_ATTEMPTS}/{MAX_ATTEMPTS}). You can no longer attempt this quiz.
          </div>
        )}
      </div>
    )
  }

  return (
    <form className="card" onSubmit={(e) => handleSubmit(e, false)} style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div
        className="row-between"
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          background: timeLeft <= 60 ? '#fef2f2' : '#ecfdf5',
          border: timeLeft <= 60 ? '1px solid #fca5a5' : '1px solid #a7f3d0',
          padding: '0.7rem 1rem',
          borderRadius: '10px',
          marginBottom: '1rem'
        }}
      >
        <strong style={{ color: '#111827' }}>{quiz.title}</strong>
        <span style={{ fontWeight: 800, color: timeLeft <= 60 ? '#dc2626' : '#0f5132' }}>
          ⏱ Time Remaining: {mins}:{secs}
        </span>
      </div>

      {questions.map((q, idx) => {
        const opts = Array.isArray(q.options)
          ? q.options
          : typeof q.options === 'string'
          ? JSON.parse(q.options || '[]')
          : [q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean)

        return (
          <div key={q.id} style={{ marginBottom: '1.25rem', paddingBottom: '1rem', borderBottom: '1px solid #e5e7eb' }}>
            <p style={{ fontWeight: 700, marginBottom: '0.5rem' }}>
              {idx + 1}. {q.question_text || q.prompt || q.question}
            </p>
            <div style={{ display: 'grid', gap: '0.45rem' }}>
              {opts.map((opt, oIdx) => {
                const label = typeof opt === 'string' ? opt : opt?.text || opt?.label || String(opt)
                const checked = answers[q.id] === label
                return (
                  <label
                    key={oIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.55rem',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      border: checked ? '2px solid #0f5132' : '1px solid #d1d5db',
                      background: checked ? '#ecfdf5' : '#ffffff',
                      cursor: 'pointer',
                      fontWeight: 500
                    }}
                  >
                    <input
                      type="radio"
                      name={`q_${q.id}`}
                      checked={checked}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: label }))}
                    />
                    <span>{label}</span>
                  </label>
                )
              })}
            </div>
          </div>
        )
      })}

      <button type="submit" className="btn" disabled={saving} style={{ width: '100%' }}>
        {saving ? 'Submitting Quiz...' : 'Submit Quiz'}
      </button>
    </form>
  )
}
