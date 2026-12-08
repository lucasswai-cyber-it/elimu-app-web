import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import { useAuth } from '../auth.jsx'

function renderInline(text) {
  const parts = []
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  let lastIndex = 0
  let match
  let key = 0

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<strong key={key++}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<em key={key++}>{token.slice(1, -1)}</em>)
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<code key={key++} className="inline-code">{token.slice(1, -1)}</code>)
    }
    lastIndex = regex.lastIndex
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }
  return parts
}

function renderMarkdown(content) {
  if (!content) return null
  const lines = content.split('\n')
  const elements = []
  let i = 0
  let key = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    // Code block ```
    if (trimmed.startsWith('```')) {
      const codeLines = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      elements.push(
        <pre key={key++} className="note-code">
          <code>{codeLines.join('\n')}</code>
        </pre>
      )
      i++
      continue
    }

    // Markdown Table | a | b |
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableRows = []
      while (i < lines.length && lines[i].trim().startsWith('|') && lines[i].trim().endsWith('|')) {
        tableRows.push(lines[i].trim())
        i++
      }
      const parsedRows = tableRows
        .filter((r) => !/^\|[\s:-]+\|$/.test(r.replace(/\|/g, '|').replace(/[^|\s:-]/g, 'x')))
        .filter((r) => !r.replace(/\|/g, '').trim().match(/^[:\-\s]+$/))
        .map((r) =>
          r
            .slice(1, -1)
            .split('|')
            .map((cell) => cell.trim())
        )

      if (parsedRows.length > 0) {
        const [header, ...body] = parsedRows
        elements.push(
          <div key={key++} className="table-wrap" style={{ margin: '1rem 0' }}>
            <table className="note-table">
              <thead>
                <tr>
                  {header.map((cell, ci) => (
                    <th key={ci}>{renderInline(cell)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci}>{renderInline(cell)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      }
      continue
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      elements.push(<h4 key={key++} className="note-h3">{renderInline(trimmed.slice(4))}</h4>)
      i++
      continue
    }
    if (trimmed.startsWith('## ')) {
      elements.push(<h3 key={key++} className="note-h2">{renderInline(trimmed.slice(3))}</h3>)
      i++
      continue
    }
    if (trimmed.startsWith('# ')) {
      elements.push(<h2 key={key++} className="note-h1">{renderInline(trimmed.slice(2))}</h2>)
      i++
      continue
    }

    // Unordered list (* or -)
    if (/^(\*|-)\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^(\*|-)\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(\*|-)\s+/, ''))
        i++
      }
      elements.push(
        <ul key={key++} className="note-ul">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      )
      continue
    }

    // Ordered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i++
      }
      elements.push(
        <ol key={key++} className="note-ol">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      )
      continue
    }

    // Empty line
    if (!trimmed) {
      i++
      continue
    }

    // Normal paragraph
    elements.push(<p key={key++} className="note-p">{renderInline(trimmed)}</p>)
    i++
  }

  return elements
}

export default function ReadNote() {
  const { id } = useParams()
  const { isStaff, profile } = useAuth()
  const [note, setNote] = useState(null)
  const [siblings, setSiblings] = useState([])
  const [linkedQuizzes, setLinkedQuizzes] = useState([])
  const [readDone, setReadDone] = useState(false)
  const [marking, setMarking] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setErr('')
      setNote(null)
      const { data, error } = await supabase
        .from('notes')
        .select('*, classes(name)')
        .eq('id', id)
        .single()

      if (!active) return
      if (error) {
        setErr(error.message)
        return
      }
      setNote(data)

      const [{ data: qz }, { data: subjNotes }] = await Promise.all([
        supabase
          .from('quizzes')
          .select('id, title, duration_minutes, published')
          .eq('note_id', id),
        supabase
          .from('notes')
          .select('id, title, position')
          .eq('subject', data.subject)
          .order('position', { ascending: true }),
      ])

      if (!active) return
      setLinkedQuizzes((qz || []).filter((q) => isStaff || q.published))
      setSiblings(subjNotes || [])

      if (!isStaff && profile?.id) {
        const { data: rd } = await supabase
          .from('note_reads')
          .select('id')
          .eq('note_id', id)
          .eq('student_id', profile.id)
          .maybeSingle()
        if (active) setReadDone(!!rd)
      }
    }
    load()
    return () => { active = false }
  }, [id, isStaff, profile?.id])

  async function markAsRead() {
    if (isStaff || readDone || marking) return
    setMarking(true)
    const { error } = await supabase
      .from('note_reads')
      .upsert({ note_id: id, student_id: profile.id }, { onConflict: 'note_id,student_id' })
    setMarking(false)
    if (!error) setReadDone(true)
    else alert(error.message)
  }

  if (err) return <div className="notice error">Error: {err}</div>
  if (!note) return <p className="muted">Loading notes...</p>

  const currentIdx = siblings.findIndex((s) => s.id === note.id)
  const prevNote = currentIdx > 0 ? siblings[currentIdx - 1] : null
  const nextNote = currentIdx >= 0 && currentIdx < siblings.length - 1 ? siblings[currentIdx + 1] : null

  return (
    <>
      <div className="row-between">
        <div>
          <span className="tag">{note.subject}</span>
          <h2 style={{ marginTop: '.4rem' }}>{note.title}</h2>
          <small className="muted">{note.classes?.name || 'All classes'}</small>
        </div>
        <div className="tags">
          <Link className="btn ghost sm" to="/notes">Back to Notes</Link>
          {isStaff && <Link className="btn sm" to={`/notes/${note.id}/edit`}>Edit</Link>}
        </div>
      </div>

      {note.summary && (
        <div className="notice" style={{ marginBottom: '1rem' }}>
          <b>Summary:</b> {note.summary}
        </div>
      )}

      <div className="card note-body">
        {renderMarkdown(note.content)}
      </div>

      {(prevNote || nextNote) && (
        <div className="row-between" style={{ marginTop: '1rem' }}>
          {prevNote ? (
            <Link className="btn ghost sm" to={`/notes/${prevNote.id}`}>
              ← {prevNote.title}
            </Link>
          ) : <span />}
          {nextNote ? (
            <Link className="btn ghost sm" to={`/notes/${nextNote.id}`}>
              {nextNote.title} →
            </Link>
          ) : <span />}
        </div>
      )}

      <div className="card" style={{ marginTop: '1rem' }}>
        {!isStaff ? (
          <div className="row-between">
            <div>
              <b>Reading Confirmation</b>
              <p className="muted" style={{ margin: '.25rem 0 0' }}>
                {readDone
                  ? 'You have already completed these notes. You can now take the linked quiz.'
                  : 'Click the button below to confirm you have read and understood these notes before taking the quiz.'}
              </p>
            </div>
            {readDone ? (
              <span className="score pass">Completed ✓</span>
            ) : (
              <button className="btn" onClick={markAsRead} disabled={marking}>
                {marking ? 'Saving...' : 'Mark as Read'}
              </button>
            )}
          </div>
        ) : (
          <p className="muted" style={{ margin: 0 }}>You are viewing this page as an Instructor/Admin.</p>
        )}

        {linkedQuizzes.length > 0 && (
          <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
            <b>Quizzes linked to this module:</b>
            <div className="tags" style={{ marginTop: '.5rem' }}>
              {linkedQuizzes.map((qz) =>
                isStaff ? (
                  <Link className="btn ghost sm" key={qz.id} to={`/quizzes/${qz.id}/edit`}>
                    {qz.title} (Edit)
                  </Link>
                ) : readDone ? (
                  <Link className="btn sm" key={qz.id} to={`/quizzes/${qz.id}/take`}>
                    Start Quiz: {qz.title}
                  </Link>
                ) : (
                  <span key={qz.id} className="tag">
                    {qz.title} (Complete reading to unlock)
                  </span>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </>
  )
}







