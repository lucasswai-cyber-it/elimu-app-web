import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export default function QuizEditor() {
  const { id } = useParams()
  const [quiz, setQuiz] = useState(null)
  const [classes, setClasses] = useState([])
  const [notes, setNotes] = useState([])
  const [questions, setQuestions] = useState([])
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const [q, c, n, qs] = await Promise.all([
      supabase.from('quizzes').select('*').eq('id', id).single(),
      supabase.from('classes').select('*').order('name'),
      supabase.from('notes').select('id, subject, title').order('subject').order('title'),
      supabase.from('questions').select('*').eq('quiz_id', id).order('position').order('id'),
    ])
    setQuiz(q.data)
    setClasses(c.data || [])
    setNotes(n.data || [])
    setQuestions(qs.data || [])
  }, [id])
  useEffect(() => { load() }, [load])

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2000) }

  async function saveQuiz(e) {
    e.preventDefault()
    const { error } = await supabase.from('quizzes').update({
      title: quiz.title,
      description: quiz.description,
      class_id: quiz.class_id || null,
      note_id: quiz.note_id || null,
      duration_minutes: Number(quiz.duration_minutes) || 10,
      published: quiz.published,
      allow_retake: quiz.allow_retake ?? true,
    }).eq('id', id)
    flash(error ? error.message : 'Saved')
  }

  async function addQuestion() {
    const { error } = await supabase.from('questions').insert({
      quiz_id: id, text: 'Question jipya', options: ['', '', '', ''], correct_index: 0, position: questions.length,
    })
    if (error) return flash(error.message)
    load()
  }

  const patchQ = (qid, patch) => setQuestions(questions.map((q) => (q.id === qid ? { ...q, ...patch } : q)))
  const patchOpt = (q, i, val) => patchQ(q.id, { options: q.options.map((o, k) => (k === i ? val : o)) })

  async function saveQuestion(q) {
    const opts = q.options.map((o) => o.trim())
    if (!q.text.trim() || opts.filter(Boolean).length < 2) return flash('Enter a question and at least two options.')
    if (!opts[q.correct_index]) return flash('The correct answer must be an option with text.')
    const { error } = await supabase.from('questions').update({ text: q.text, options: opts, correct_index: q.correct_index }).eq('id', q.id)
    flash(error ? error.message : 'Question saved')
  }

  async function removeQuestion(q) {
    if (!confirm('Delete this question?')) return
    await supabase.from('questions').delete().eq('id', q.id)
    load()
  }

  if (!quiz) return <div className="center-note">Loading...</div>

  return (
    <>
      <div className="row-between">
        <h2>Edit quiz</h2>
        <Link to="/quizzes">Back</Link>
      </div>

      <form className="card" onSubmit={saveQuiz}>
        <label>Title
          <input required value={quiz.title} onChange={(e) => setQuiz({ ...quiz, title: e.target.value })} />
        </label>
        <label>Description
          <textarea rows="2" value={quiz.description || ''} onChange={(e) => setQuiz({ ...quiz, description: e.target.value })} />
        </label>
        <div className="grid2">
          <label>Class
            <select value={quiz.class_id || ''} onChange={(e) => setQuiz({ ...quiz, class_id: e.target.value })}>
              <option value="">All classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Duration (minutes)
            <input type="number" min="1" value={quiz.duration_minutes} onChange={(e) => setQuiz({ ...quiz, duration_minutes: e.target.value })} />
          </label>
        </div>
        <label>Notes required to read before taking quiz (optional)
          <select value={quiz.note_id || ''} onChange={(e) => setQuiz({ ...quiz, note_id: e.target.value })}>
            <option value="">-- No prerequisite notes --</option>
            {notes.map((n) => (
              <option key={n.id} value={n.id}>{n.subject}: {n.title}</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={quiz.published} onChange={(e) => setQuiz({ ...quiz, published: e.target.checked })} />
          Published (students wanaweza kuiona)
        </label>
        <label className="check">
          <input type="checkbox" checked={quiz.allow_retake ?? true} onChange={(e) => setQuiz({ ...quiz, allow_retake: e.target.checked })} />
          Ruhusu students kuBacka quiz hii
        </label>
        <div className="actions"><span className="spacer" /><button className="btn">Save quiz</button></div>
      </form>

      <div className="row-between">
        <h3>Questions ({questions.length})</h3>
        <button className="btn" onClick={addQuestion}>Add Question</button>
      </div>

      {questions.map((q, n) => (
        <div className="card question" key={q.id}>
          <label>Question {n + 1}
            <textarea rows="2" value={q.text} onChange={(e) => patchQ(q.id, { text: e.target.value })} />
          </label>
          <p className="muted small">Select the radio button for the correct answer.</p>
          {q.options.map((o, i) => (
            <div className="opt-edit" key={i}>
              <input type="radio" name={`c-${q.id}`} checked={q.correct_index === i} onChange={() => patchQ(q.id, { correct_index: i })} aria-label={`Correct Answer ni ${LETTERS[i]}`} />
              <span className="letter">{LETTERS[i]}</span>
              <input value={o} onChange={(e) => patchOpt(q, i, e.target.value)} placeholder={`Option ${LETTERS[i]}`} />
            </div>
          ))}
          <div className="actions">
            <button className="btn danger sm" onClick={() => removeQuestion(q)}>Delete</button>
            <span className="spacer" />
            <button className="btn sm" onClick={() => saveQuestion(q)}>Save Question</button>
          </div>
        </div>
      ))}

      {msg && <div className="toast">{msg}</div>}
    </>
  )
}








