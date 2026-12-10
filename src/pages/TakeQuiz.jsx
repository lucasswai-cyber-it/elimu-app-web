import MarkdownBody from '../components/MarkdownBody'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

const QUIZ_SECONDS = 300
const MAX_ATTEMPTS = 2

export default function TakeQuiz() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [uid, setUid] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [pastAttempts, setPastAttempts] = useState([])
  const [hasStarted, setHasStarted] = useState(false)
  const [answers, setAnswers] = useState({})
  const [secondsLeft, setSecondsLeft] = useState(QUIZ_SECONDS)
  const [result, setResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [savedNotice, setSavedNotice] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(true)
  const autoSubmittedRef = useRef(false)
  const latestAnswersRef = useRef({})

  useEffect(() => {
    latestAnswersRef.current = answers
  }, [answers])

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      const userId = authData?.user?.id || null
      setUid(userId)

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

      if (userId) {
        const { data: attData } = await supabase
          .from('attempts')
          .select('*')
          .eq('quiz_id', id)
          .eq('student_id', userId)
          .order('created_at', { ascending: true })
        setPastAttempts(attData || [])
      }

      const sorted = (qsData || []).sort((a, b) => (a.order_index ?? a.position ?? 0) - (b.order_index ?? b.position ?? 0))
      setQuestions(sorted)
      setSecondsLeft(QUIZ_SECONDS)
      setHasStarted(false)
      autoSubmittedRef.current = false
      setLoading(false)
    }
    load()
  }, [id])

  useEffect(() => {
    if (!hasStarted || loading || result || !quiz || questions.length === 0) return

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true
            submitQuizNow(true)
          }
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [hasStarted, loading, result, quiz, questions.length])

  function handleStartAttempt() {
    if (pastAttempts.length >= MAX_ATTEMPTS) return
    setAnswers({})
    setResult(null)
    setSavedNotice('')
    setSecondsLeft(QUIZ_SECONDS)
    autoSubmittedRef.current = false
    setHasStarted(true)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function formatTime(secs) {
    const m = String(Math.floor(secs / 60)).padStart(2, '0')
    const s = String(secs % 60).padStart(2, '0')
    return `${m}:${s}`
  }

  function getPrompt(q, idx) {
    return (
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
    )
  }

  function getOptions(q) {
    if (Array.isArray(q.options)) return q.options
    if (typeof q.options === 'string') {
      try {
        const parsed = JSON.parse(q.options)
        if (Array.isArray(parsed)) return parsed
      } catch {}
    }
    return [q.option_a, q.option_b, q.option_c, q.option_d].filter((v) => v !== undefined && v !== null && v !== '')
  }

  function getCorrectIndex(q, opts) {
    const correct = q.correct_answer ?? q.answer ?? q.correct_option ?? q.correct_index
    if (correct === undefined || correct === null) return -1
    if (typeof correct === 'number') return correct
    const cStr = String(correct).trim()
    if (/^[0-9]+$/.test(cStr)) return Number(cStr)
    const letterMap = { a: 0, b: 1, c: 2, d: 3 }
    if (cStr.toLowerCase() in letterMap) return letterMap[cStr.toLowerCase()]
    return opts.findIndex((o) => String(o).trim().toLowerCase() === cStr.toLowerCase())
  }

  async function submitQuizNow(isTimeUp = false) {
    if (submitting) return
    setSubmitting(true)
    setErr('')

    const currentAnswers = latestAnswersRef.current
    let score = 0
    const breakdown = questions.map((q, idx) => {
      const qKey = q.id ?? idx
      const opts = getOptions(q)
      const chosenIdx = currentAnswers[qKey]
      const correctIdx = getCorrectIndex(q, opts)
      const isRight = chosenIdx !== undefined && chosenIdx === correctIdx
      if (isRight) score += 1

      return {
        qKey,
        number: idx + 1,
        prompt: getPrompt(q, idx),
        options: opts,
        chosenIdx,
        chosenText: chosenIdx !== undefined && opts[chosenIdx] !== undefined ? opts[chosenIdx] : 'Not answered',
        correctIdx,
        correctText: correctIdx >= 0 && opts[correctIdx] !== undefined ? opts[correctIdx] : 'N/A',
        isRight
      }
    })

    const total = questions.length

    if (uid) {
      const { data: inserted, error: insErr } = await supabase
        .from('attempts')
        .insert({
          quiz_id: id,
          student_id: uid,
          score,
          total,
          answers: currentAnswers
        })
        .select()

      if (insErr) {
        const { data: fbData, error: fallbackErr } = await supabase
          .from('attempts')
          .insert({
            quiz_id: id,
            student_id: uid,
            score,
            total
          })
          .select()
        if (fallbackErr) {
          setSubmitting(false)
          return setErr('Failed to save score: ' + fallbackErr.message)
        }
        setPastAttempts((prev) => [...prev, ...(fbData || [{ score, total }])])
      } else {
        setPastAttempts((prev) => [...prev, ...(inserted || [{ score, total }])])
      }
    }

    setResult({ score, total, breakdown })
    setSavedNotice(
      isTimeUp
        ? 'Time is up (05:00)! Your quiz attempt was submitted automatically.'
        : 'Your attempt and answers have been saved to your account.'
    )
    setSubmitting(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function downloadReviewFile() {
    if (!result || !quiz) return
    const pct = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0
    const lines = [
      'ELIMU APP - QUIZ REVIEW SHEET',
      `Quiz: ${quiz.title}`,
      `Score: ${result.score}/${result.total} (${pct}%)`,
      `Attempts Used: ${pastAttempts.length}/${MAX_ATTEMPTS}`,
      `Date: ${new Date().toLocaleString()}`,
      '--------------------------------------------------',
      ''
    ]
    result.breakdown.forEach((item) => {
      lines.push(`${item.number}. ${item.prompt}`)
      lines.push(`   Status: ${item.isRight ? 'CORRECT' : 'INCORRECT'}`)
      lines.push(`   Your Answer: ${item.chosenText}`)
      if (!item.isRight) lines.push(`   Correct Answer: ${item.correctText}`)
      lines.push('')
    })

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${quiz.title.replace(/[^a-z0-9]+/gi, '_')}_Review.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    setSavedNotice('Review sheet downloaded to your device!')
  }

  if (loading) return <div className="center-note">Loading quiz details...</div>

  if (err && !quiz) {
    return (
      <div className="card">
        <div className="notice error">{err}</div>
        <Link className="btn ghost sm" to="/quizzes" style={{ marginTop: '1rem' }}>Back to Quizzes</Link>
      </div>
    )
  }

  const attemptsUsed = pastAttempts.length
  const attemptsLeft = Math.max(0, MAX_ATTEMPTS - attemptsUsed)

  // PRE-ATTEMPT SCREEN (Before "Start Attempt" is clicked)
  if (!hasStarted && !result) {
    return (
      <div className="card" style={{ maxWidth: '580px', margin: '1rem auto' }}>
        <div className="row-between" style={{ marginBottom: '0.75rem' }}>
          <span className="tag" style={{ background: '#ecfdf5', color: '#0f5132', fontWeight: 700 }}>
            Quiz Assessment
          </span>
          <Link className="btn ghost sm" to="/quizzes">Back to Quizzes</Link>
        </div>

        <h2 style={{ marginBottom: '0.5rem' }}>{quiz.title}</h2>
        {quiz.description && <p style={{ color: '#4b5563', marginBottom: '1rem' }}>{quiz.description}</p>}

        <div
          style={{
            background: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: '12px',
            padding: '1rem',
            marginBottom: '1rem',
            display: 'grid',
            gap: '0.5rem'
          }}
        >
          <div><b>Attempts allowed:</b> {MAX_ATTEMPTS}</div>
          <div><b>Attempts used:</b> {attemptsUsed} of {MAX_ATTEMPTS} ({attemptsLeft} remaining)</div>
          <div><b>Time limit:</b> 5 minutes (countdown starts when you click Start Attempt)</div>
          <div><b>Total questions:</b> {questions.length}</div>
        </div>

        {pastAttempts.length > 0 && (
          <div style={{ marginBottom: '1rem' }}>
            <b>Your Previous Attempts:</b>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.4rem' }}>
              {pastAttempts.map((att, idx) => (
                <div
                  key={att.id || idx}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    background: '#ecfdf5',
                    border: '1px solid #a7f3d0',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>Attempt {idx + 1}</span>
                  <b>Score: {att.score}/{att.total}</b>
                </div>
              ))}
            </div>
          </div>
        )}

        {attemptsLeft <= 0 ? (
          <div className="notice error">
            You have reached the maximum of {MAX_ATTEMPTS} attempts for this quiz. No more attempts are allowed.
          </div>
        ) : questions.length === 0 ? (
          <div className="notice error">This quiz has no questions available yet.</div>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={handleStartAttempt}
            style={{ width: '100%', padding: '0.8rem', fontSize: '1rem' }}
          >
            Start Attempt (Attempt {attemptsUsed + 1} of {MAX_ATTEMPTS})
          </button>
        )}
      </div>
    )
  }

  // POST-SUBMISSION REVIEW SCREEN
  if (result) {
    const pct = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0
    return (
      <>
        <div className="card">
          <h2>{quiz.title} - Quiz Review</h2>
          {savedNotice && <div className="notice ok" style={{ margin: '0.75rem 0' }}>{savedNotice}</div>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', margin: '1rem 0' }}>
            <div style={{ fontSize: '1.25rem' }}>
              Score: <b style={{ color: pct >= 50 ? '#0f5132' : '#dc2626' }}>{result.score}/{result.total} ({pct}%)</b>
            </div>
            <span className="tag" style={{ background: '#ecfdf5', color: '#0f5132' }}>Correct: {result.score}</span>
            <span className="tag" style={{ background: '#fef2f2', color: '#dc2626' }}>Incorrect: {result.total - result.score}</span>
            <span className="tag">Attempts: {attemptsUsed}/{MAX_ATTEMPTS}</span>
          </div>

          <div className="actions" style={{ flexWrap: 'wrap', gap: '0.6rem' }}>
            <button type="button" className="btn" onClick={downloadReviewFile}>Save / Download Review</button>
            <button type="button" className="btn ghost" onClick={() => window.print()}>Print / Save PDF</button>
            {attemptsLeft > 0 ? (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setResult(null)
                  setHasStarted(false)
                }}
              >
                Re-attempt Quiz ({attemptsLeft} left)
              </button>
            ) : (
              <span className="tag" style={{ background: '#fef2f2', color: '#dc2626' }}>
                Max Attempts Used (2/2)
              </span>
            )}
            <button type="button" className="btn ghost" onClick={() => navigate('/results')}>All Results</button>
          </div>
        </div>

        <h3 style={{ margin: '1.25rem 0 0.75rem' }}>Question-by-Question Review</h3>

        {result.breakdown.map((item) => (
          <div className="card" key={item.qKey} style={{ borderLeft: item.isRight ? '4px solid #0f5132' : '4px solid #dc2626' }}>
            <div className="row-between" style={{ marginBottom: '0.5rem' }}>
              <b>{item.number}. {item.prompt}</b>
              <span
                className="tag"
                style={{
                  background: item.isRight ? '#ecfdf5' : '#fef2f2',
                  color: item.isRight ? '#0f5132' : '#dc2626',
                  fontWeight: 700
                }}
              >
                {item.isRight ? 'Correct' : 'Incorrect'}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: '0.5rem' }}>
              {item.options.map((opt, oIdx) => {
                const isUserChoice = oIdx === item.chosenIdx
                const isRightOption = oIdx === item.correctIdx
                let bg = '#ffffff'
                let border = '1px solid #e5e7eb'
                let labelTag = null

                if (isRightOption) {
                  bg = '#ecfdf5'
                  border = '1.5px solid #0f5132'
                  labelTag = <b style={{ color: '#0f5132', marginLeft: 'auto' }}>Correct Answer</b>
                } else if (isUserChoice && !item.isRight) {
                  bg = '#fef2f2'
                  border = '1.5px solid #dc2626'
                  labelTag = <b style={{ color: '#dc2626', marginLeft: 'auto' }}>Your Answer</b>
                }

                return (
                  <div
                    key={oIdx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      padding: '0.55rem 0.75rem',
                      borderRadius: '8px',
                      background: bg,
                      border
                    }}
                  >
                    <span>{opt}</span>
                    {labelTag}
                  </div>
                )
              })}
            </div>

            {!item.isRight && (
              <p style={{ marginTop: '0.65rem', fontSize: '0.9rem', color: '#374151' }}>
                <b>Your Answer:</b> <span style={{ color: '#dc2626' }}>{item.chosenText}</span> |{' '}
                <b>Correct Answer:</b> <span style={{ color: '#0f5132' }}>{item.correctText}</span>
              </p>
            )}
          </div>
        ))}
      </>
    )
  }

  // ACTIVE QUIZ ATTEMPT SCREEN (Countdown running)
  const isLowTime = secondsLeft <= 60

  return (
    <form onSubmit={(e) => { e.preventDefault(); submitQuizNow(false) }}>
      <div
        className="card"
        style={{
          position: 'sticky',
          top: '3.6rem',
          zIndex: 25,
          marginBottom: '1rem',
          padding: '0.85rem 1rem',
          background: isLowTime ? '#fef2f2' : '#ecfdf5',
          border: isLowTime ? '2px solid #dc2626' : '2px solid #0f5132',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.6rem'
        }}
      >
        <div>
          <b style={{ display: 'block', color: '#111827', fontSize: '1rem' }}>{quiz.title}</b>
          <small style={{ color: '#374151' }}>Attempt {attemptsUsed + 1} of {MAX_ATTEMPTS} · {questions.length} Questions</small>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span
            style={{
              display: 'inline-block',
              padding: '0.45rem 0.9rem',
              borderRadius: '999px',
              background: isLowTime ? '#dc2626' : '#0f5132',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '1.05rem',
              letterSpacing: '0.03em'
            }}
          >
            Time Remaining: {formatTime(secondsLeft)}
          </span>
        </div>
      </div>

      {err && <div className="notice error" style={{ marginBottom: '1rem' }}>{err}</div>}

      {questions.map((q, idx) => {
        const qKey = q.id ?? idx
        const opts = getOptions(q)
        const prompt = getPrompt(q, idx)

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
          {submitting ? 'Submitting Attempt...' : 'Submit Attempt'}
        </button>
      </div>
    </form>
  )
}


