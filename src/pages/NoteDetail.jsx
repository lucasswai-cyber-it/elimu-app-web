import MarkdownBody from '../components/MarkdownBody'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

function parseBold(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g)
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**')) {
      return <strong key={i} style={{ color: '#0f5132' }}>{p.slice(2, -2)}</strong>
    }
    return p.replace(/\*/g, '')
  })
}

export function CleanNoteView({ text }) {
  if (!text) return null
  const lines = String(text).split(/\r?\n/)

  return (
    <div style={{ lineHeight: 1.75, color: '#1f2937', fontSize: '1rem' }}>
      {lines.map((raw, idx) => {
        const line = raw.trim()
        if (!line) return <div key={idx} style={{ height: '0.6rem' }} />

        if (/^#{1,4}\s+/.test(line)) {
          const heading = line.replace(/^#{1,4}\s+/, '').replace(/\*/g, '')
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
              {heading}
            </h3>
          )
        }

        if (/^(\*|-|•)\s+/.test(line)) {
          const item = line.replace(/^(\*|-|•)\s+/, '')
          return (
            <div key={idx} style={{ display: 'flex', gap: '0.55rem', marginBottom: '0.45rem', paddingLeft: '0.4rem' }}>
              <span style={{ color: '#0f5132', fontWeight: 800 }}>•</span>
              <span>{parseBold(item)}</span>
            </div>
          )
        }

        return (
          <p key={idx} style={{ marginBottom: '0.6rem' }}>
            {parseBold(line)}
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

  useEffect(() => {
    async function load() {
      const { data: authData } = await supabase.auth.getUser()
      const userId = authData?.user?.id || null
      setUid(userId)

      const { data } = await supabase.from('notes').select('*, subjects(name)').eq('id', id).maybeSingle()
      setNote(data || null)

      if (userId && data) {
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
  if (!note) return <div className="card"><p>Note not found.</p><Link className="btn ghost sm" to="/notes">Back to Notes</Link></div>

  const bodyText = note.content || note.body || note.text || note.description || ''

  return (
    <div className="card" style={{ maxWidth: '820px', margin: '0 auto' }}>
      <div className="row-between" style={{ marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <span className="tag" style={{ background: '#ecfdf5', color: '#0f5132', fontWeight: 700 }}>
          {note.subjects?.name || 'Study Module'}
        </span>
        <Link className="btn ghost sm" to="/notes">← Back to Notes</Link>
      </div>

      <h2 style={{ color: '#111827', marginBottom: '0.75rem' }}>{note.title}</h2>
      <CleanNoteView text={bodyText} />

      <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '1.5rem 0 1rem' }} />
      <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
        <button type="button" className={completed ? 'btn ghost' : 'btn'} onClick={toggleCompleted}>
          {completed ? '✓ Marked as Completed' : 'Mark as Completed'}
        </button>
        <Link className="btn ghost" to="/quizzes">Practice Quizzes →</Link>
      </div>
    </div>
  )
}

