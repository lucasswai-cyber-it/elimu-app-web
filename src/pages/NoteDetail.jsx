import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function renderInlineBold(text) {
  const cleaned = text.replace(/\*\*\*/g, '**')
  const parts = cleaned.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} style={{ color: '#0f5132' }}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={i}>{part.slice(1, -1)}</em>
    }
    return part.replace(/\*/g, '')
  })
}

function FormattedNoteBody({ content }) {
  if (!content) return <p style={{ color: '#6b7280' }}>No content available for this module.</p>

  const lines = String(content).split(/\r?\n/)

  return (
    <div style={{ lineHeight: 1.75, color: '#1f2937', fontSize: '1rem' }}>
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim()
        if (!line) return <div key={idx} style={{ height: '0.65rem' }} />

        // Headings (#, ##, ###)
        if (/^#{1,4}\s+/.test(line)) {
          const title = line.replace(/^#{1,4}\s+/, '').replace(/\*/g, '')
          return (
            <h3
              key={idx}
              style={{
                color: '#0f5132',
                marginTop: '1.25rem',
                marginBottom: '0.45rem',
                fontSize: '1.15rem',
                borderBottom: '1px solid #d1fae5',
                paddingBottom: '0.25rem'
              }}
            >
              {title}
            </h3>
          )
        }

        // Bullet points (*, -, •)
        if (/^(\*|-|•)\s+/.test(line)) {
          const itemText = line.replace(/^(\*|-|•)\s+/, '')
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.55rem',
                marginBottom: '0.4rem',
                paddingLeft: '0.5rem'
              }}
            >
              <span style={{ color: '#0f5132', fontWeight: 800 }}>•</span>
              <span>{renderInlineBold(itemText)}</span>
            </div>
          )
        }

        // Numbered list (1., 2., etc.)
        const numMatch = line.match(/^(\d+\.)\s+(.*)/)
        if (numMatch) {
          return (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.55rem',
                marginBottom: '0.45rem',
                paddingLeft: '0.4rem'
              }}
            >
              <strong style={{ color: '#0f5132', minWidth: '1.4rem' }}>{numMatch[1]}</strong>
              <span>{renderInlineBold(numMatch[2])}</span>
            </div>
          )
        }

        // Standard paragraph
        return (
          <p key={idx} style={{ marginBottom: '0.6rem' }}>
            {renderInlineBold(line)}
          </p>
        )
      })}
    </div>
  )
}

export default function NoteDetail() {
  const { id } = useParams()
  const [note, setNote] = useState(null)
  const [completed, setCompleted] = useState(false)
  const [uid, setUid] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      const userId = authData?.user?.id || null
      setUid(userId)

      const { data, error } = await supabase
        .from('notes')
        .select('*, subjects(name)')
        .eq('id', id)
        .maybeSingle()

      if (error || !data) {
        setErr(error?.message || 'Note not found.')
        setLoading(false)
        return
      }
      setNote(data)

      if (userId) {
        const { data: readRow } = await supabase
          .from('note_reads')
          .select('id')
          .eq('note_id', id)
          .eq('student_id', userId)
          .maybeSingle()
        setCompleted(Boolean(readRow))
      }

      setLoading(false)
    }
    load()
  }, [id])

  async function toggleCompleted() {
    if (!uid || !note) return
    if (completed) {
      await supabase.from('note_reads').delete().eq('note_id', id).eq('student_id', uid)
      setCompleted(false)
    } else {
      await supabase.from('note_reads').upsert({ note_id: id, student_id: uid })
      setCompleted(true)
    }
  }

  if (loading) return <div className="center-note">Loading study module...</div>

  if (err || !note) {
    return (
      <div className="card">
        <div className="notice error">{err || 'Note not found.'}</div>
        <Link className="btn ghost sm" to="/notes" style={{ marginTop: '1rem' }}>
          Back to Notes
        </Link>
      </div>
    )
  }

  const bodyText = note.content || note.body || note.text || note.description || ''

  return (
    <div className="card" style={{ maxWidth: '820px', margin: '0 auto' }}>
      <div className="row-between" style={{ marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span className="tag" style={{ background: '#ecfdf5', color: '#0f5132', fontWeight: 700 }}>
          {note.subjects?.name || 'Study Module'}
        </span>
        <Link className="btn ghost sm" to="/notes">
          ← Back to Notes
        </Link>
      </div>

      <h2 style={{ color: '#111827', marginBottom: '0.5rem' }}>{note.title}</h2>
      {note.summary && (
        <p style={{ color: '#4b5563', fontStyle: 'italic', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #e5e7eb' }}>
          {note.summary.replace(/\*/g, '')}
        </p>
      )}

      <FormattedNoteBody content={bodyText} />

      <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '1.5rem 0 1rem' }} />

      <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <button
          type="button"
          className={completed ? 'btn ghost' : 'btn'}
          onClick={toggleCompleted}
        >
          {completed ? '✓ Marked as Completed' : 'Mark as Completed'}
        </button>

        <Link className="btn ghost" to="/quizzes">
          Practice Quizzes →
        </Link>
      </div>
    </div>
  )
}
