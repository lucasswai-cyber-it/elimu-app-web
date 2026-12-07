import { useEffect, useState } from 'react'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export default function Results() {
  const { isStaff, profile } = useAuth()
  const [rows, setRows] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [quizId, setQuizId] = useState('')
  const [loaded, setLoaded] = useState(false)
  const [selected, setSelected] = useState(null)
  const [review, setReview] = useState([])
  const [loadingRev, setLoadingRev] = useState(false)

  useEffect(() => {
    async function load() {
      let q = supabase
        .from('attempts')
        .select('id, score, total, created_at, quiz_id, quizzes(title), profiles(full_name, reg_no)')
        .order('created_at', { ascending: false })
      if (!isStaff) q = q.eq('student_id', profile.id)
      const { data } = await q
      setRows(data || [])
      const { data: qz } = await supabase.from('quizzes').select('id, title').order('title')
      setQuizzes(qz || [])
      setLoaded(true)
    }
    load()
  }, [isStaff, profile.id])

  async function openReview(r) {
    setSelected(r)
    setReview([])
    setLoadingRev(true)
    const { data } = await supabase.rpc('get_attempt_review', { p_attempt_id: r.id })
    setReview(data || [])
    setLoadingRev(false)
  }

  const shown = quizId ? rows.filter((r) => r.quiz_id === quizId) : rows
  const avg = shown.length ? Math.round(shown.reduce((s, r) => s + (r.score / r.total) * 100, 0) / shown.length) : 0

  function exportCsv() {
    const head = ['Mwanafunzi', 'Namba', 'Quiz', 'Alama', 'Jumla', 'Asilimia', 'Tarehe']
    const lines = shown.map((r) => [
      r.profiles?.full_name, r.profiles?.reg_no, r.quizzes?.title, r.score, r.total,
      Math.round((r.score / r.total) * 100), new Date(r.created_at).toLocaleString('sw-TZ'),
    ].map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    const blob = new Blob(['\ufeff' + [head.join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'matokeo.csv'
    a.click()
  }

  return (
    <>
      <div className="row-between">
        <h2>{isStaff ? 'Matokeo ya wanafunzi' : 'Matokeo yangu'}</h2>
        {isStaff && shown.length > 0 && <button className="btn ghost sm" onClick={exportCsv}>Pakua CSV</button>}
      </div>

      <div className="toolbar">
        <select value={quizId} onChange={(e) => setQuizId(e.target.value)}>
          <option value="">Quiz zote</option>
          {quizzes.map((q) => <option key={q.id} value={q.id}>{q.title}</option>)}
        </select>
        {shown.length > 0 && <span className="muted">Wastani: <b>{avg}%</b> · majaribio {shown.length}</span>}
      </div>

      <div className="card flush">
        {loaded && shown.length === 0 && <p className="muted pad">Hakuna matokeo bado.</p>}
        <ul className="list">
          {shown.map((r) => {
            const pct = Math.round((r.score / r.total) * 100)
            return (
              <li key={r.id} className="clickable" onClick={() => openReview(r)}>
                <div>
                  <b>{isStaff ? r.profiles?.full_name : r.quizzes?.title}</b>
                  <small>
                    {isStaff ? `${r.quizzes?.title} · ` : ''}{new Date(r.created_at).toLocaleDateString('sw-TZ')} · Bofya kuona majibu
                  </small>
                </div>
                <span className={`score ${pct >= 50 ? 'pass' : 'fail'}`}>{r.score}/{r.total} · {pct}%</span>
              </li>
            )
          })}
        </ul>
      </div>

      {selected && (
        <div className="modal-bg" onClick={() => setSelected(null)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '85vh', overflowY: 'auto' }}>
            <div className="row-between">
              <h3>{selected.quizzes?.title}</h3>
              <button type="button" className="btn ghost sm" onClick={() => setSelected(null)}>Funga</button>
            </div>
            <p className="muted">
              {isStaff && selected.profiles?.full_name ? `${selected.profiles.full_name} · ` : ''}
              Alama: <b>{selected.score}/{selected.total}</b> ({Math.round((selected.score / selected.total) * 100)}%)
            </p>
            {loadingRev && <p className="muted">Inapakia masahihisho...</p>}
            {review.map((item, idx) => {
              const isRight = item.selected_index === item.correct_index
              return (
                <div key={item.question_id} style={{ borderTop: '1px solid #e5e7eb', paddingTop: '0.75rem', marginTop: '0.75rem' }}>
                  <b>{idx + 1}. {item.text}</b>
                  <div className="options" style={{ marginTop: '0.4rem' }}>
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
                        {i === item.correct_index && <small style={{ marginLeft: 'auto', fontWeight: 600 }}>✓ Sahihi</small>}
                        {i === item.selected_index && !isRight && <small style={{ marginLeft: 'auto', color: '#dc2626' }}>✗ Ulichagua</small>}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}
