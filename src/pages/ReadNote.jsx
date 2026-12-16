import TopicQA from '../components/TopicQA'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'
import MarkdownBody from '../components/MarkdownBody'

export default function NoteDetail() {
  const params = useParams()
  const noteId = params.id || params.noteId || Object.values(params)[0]
  const navigate = useNavigate()
  const [note, setNote] = useState(null)
  const [subjectName, setSubjectName] = useState('Study Module')
  const [subjectNotes, setSubjectNotes] = useState([])
  const [completed, setCompleted] = useState(false)
  const [uid, setUid] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const { data: authData } = await supabase.auth.getUser()
      const userId = authData?.user?.id || null
      setUid(userId)

      if (!noteId) {
        setNote(null)
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('notes')
        .select('*')
        .eq('id', noteId)
        .maybeSingle()

      if (error || !data) {
        setNote(null)
        setLoading(false)
        return
      }
      setNote(data)

      if (data.subject_id) {
        const { data: subj } = await supabase
          .from('subjects')
          .select('name')
          .eq('id', data.subject_id)
          .maybeSingle()
        if (subj?.name) setSubjectName(subj.name)
      }

      let query = supabase.from('notes').select('id, title, subject_id, created_at')
      if (data.subject_id) {
        query = query.eq('subject_id', data.subject_id)
      }
      const { data: siblings } = await query.order('created_at', { ascending: true })
      const ordered = (siblings || []).sort((a, b) =>
        String(a.title || '').localeCompare(String(b.title || ''), undefined, { numeric: true })
      )
      setSubjectNotes(ordered)

      if (userId) {
        const { data: readRow } = await supabase
          .from('note_reads')
          .select('id')
          .eq('note_id', noteId)
          .eq('student_id', userId)
          .maybeSingle()
        setCompleted(Boolean(readRow))
      }

      setLoading(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    load()
  }, [noteId])

  async function markAndGo(targetId) {
    if (uid && note && !completed) {
      await supabase.from('note_reads').upsert({ note_id: noteId, student_id: uid })
      setCompleted(true)
    }
    navigate(`/notes/${targetId}`)
  }

  async function toggleCompleted() {
    if (!uid || !note) return
    if (completed) {
      await supabase.from('note_reads').delete().eq('note_id', noteId).eq('student_id', uid)
      setCompleted(false)
    } else {
      await supabase.from('note_reads').upsert({ note_id: noteId, student_id: uid })
      setCompleted(true)
    }
  }

  if (loading) return <div className="center-note">Loading study page...</div>
  if (!note) {
    return (
      <div className="card">
        <p>Study page not found.</p>
        <Link className="btn ghost sm" to="/notes">← Back to Notes</Link>
      </div>
    )
  }

  const currentIndex = subjectNotes.findIndex((item) => String(item.id) === String(note.id))
  const totalPages = subjectNotes.length > 0 ? subjectNotes.length : 1
  const currentPage = currentIndex >= 0 ? currentIndex + 1 : 1
  const prevNote = currentIndex > 0 ? subjectNotes[currentIndex - 1] : null
  const nextNote = currentIndex >= 0 && currentIndex < subjectNotes.length - 1 ? subjectNotes[currentIndex + 1] : null
  const progressPct = Math.round((currentPage / totalPages) * 100)
  const bodyText = note.content || note.body || note.text || note.description || ''

  return (
    <div className="card" style={{ maxWidth: '820px', margin: '0 auto' }}>
      <div className="row-between" style={{ marginBottom: '0.65rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="tag" style={{ background: '#ecfdf5', color: '#0f5132', fontWeight: 700 }}>
            {subjectName}
          </span>
          <span className="tag" style={{ background: '#f3f4f6', color: '#111827', fontWeight: 700 }}>
            Page {currentPage} of {totalPages}
          </span>
        </div>
        <Link className="btn ghost sm" to="/notes">← All Subjects</Link>
      </div>

      <div style={{ width: '100%', height: '6px', background: '#e5e7eb', borderRadius: '999px', overflow: 'hidden', marginBottom: '1rem' }}>
        <div style={{ width: `${progressPct}%`, height: '100%', background: '#0f5132', transition: 'width 0.3s ease' }} />
      </div>

      <h2 style={{ color: '#111827', marginBottom: '0.75rem' }}>{note.title}</h2>

      <MarkdownBody content={bodyText} />

      <hr style={{ border: 0, borderTop: '1px solid #e5e7eb', margin: '1.5rem 0 1rem' }} />

      <div className="row-between" style={{ flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem' }}>
        {prevNote ? (
          <button type="button" className="btn ghost" onClick={() => navigate(`/notes/${prevNote.id}`)}>
            ← Previous Page
          </button>
        ) : (
          <Link className="btn ghost" to="/notes">
            ← Back to List
          </Link>
        )}

        <button
          type="button"
          className="btn ghost sm"
          onClick={toggleCompleted}
          style={{ borderColor: completed ? '#0f5132' : undefined, color: completed ? '#0f5132' : undefined }}
        >
          {completed ? '✓ Completed' : 'Mark Page Read'}
        </button>

        {nextNote ? (
          <button type="button" className="btn" onClick={() => markAndGo(nextNote.id)}>
            Next Page →
          </button>
        ) : (
          <button
            type="button"
            className="btn"
            onClick={async () => {
              if (uid && note && !completed) {
                await supabase.from('note_reads').upsert({ note_id: noteId, student_id: uid })
              }
              navigate('/quizzes')
            }}
          >
            ✓ Finish & Take Quiz →
          </button>
        )}
      </div>

      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.4rem', paddingTop: '0.5rem' }}>
          {subjectNotes.map((item, idx) => {
            const isCurrent = String(item.id) === String(note.id)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(`/notes/${item.id}`)}
                style={{
                  minWidth: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  border: isCurrent ? '2px solid #0f5132' : '1px solid #d1d5db',
                  background: isCurrent ? '#0f5132' : '#ffffff',
                  color: isCurrent ? '#ffffff' : '#374151',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {idx + 1}
              </button>
            )
          })}
        </div>
      )}
      <TopicQA noteId={note?.id} />
    </div>
  )
}
