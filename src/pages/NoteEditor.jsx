import MarkdownBody from '../components/MarkdownBody'
import { useEffect, useState, useCallback } from 'react'
import { Link, useParams } from 'react-router-dom'
import { supabase } from '../supabaseClient'

const DEFAULT_SUBJECTS = [
  'Subject of 1',
  'Subject of 2',
  'Subject of 3',
  'Subject of 4',
  'Subject of 5',
]

export default function NoteEditor() {
  const { id } = useParams()
  const [note, setNote] = useState(null)
  const [classes, setClasses] = useState([])
  const [msg, setMsg] = useState('')

  const load = useCallback(async () => {
    const [n, c] = await Promise.all([
      supabase.from('notes').select('*').eq('id', id).single(),
      supabase.from('classes').select('*').order('name'),
    ])
    setNote(n.data)
    setClasses(c.data || [])
  }, [id])

  useEffect(() => { load() }, [load])

  const flash = (t) => { setMsg(t); setTimeout(() => setMsg(''), 2500) }

  async function save(e) {
    e.preventDefault()
    const { error } = await supabase.from('notes').update({
      subject: note.subject.trim() || 'Subject of 1',
      title: note.title.trim(),
      summary: note.summary || '',
      content: note.content || '',
      class_id: note.class_id || null,
      position: Number(note.position) || 0,
      published: note.published,
    }).eq('id', id)
    flash(error ? error.message : 'Notes saved!')
  }

  if (!note) return <div className="center-note">Loading...</div>

  return (
    <>
      <div className="row-between">
        <h2>Edit Notes za Subject</h2>
        <div className="tags">
          <Link className="btn ghost sm" to={`/notes/${id}`}>Hakiki</Link>
          <Link to="/notes">Back</Link>
        </div>
      </div>

      <form className="card" onSubmit={save}>
        <div className="grid2">
          <label>Subject (e.g. Computer Networks)
            <input
              list="subjects-list"
              required
              value={note.subject || ''}
              onChange={(e) => setNote({ ...note, subject: e.target.value })}
              placeholder="Mf. Subject of 1: Networking"
            />
            <datalist id="subjects-list">
              {DEFAULT_SUBJECTS.map((s) => <option key={s} value={s} />)}
            </datalist>
          </label>
          <label>Class
            <select value={note.class_id || ''} onChange={(e) => setNote({ ...note, class_id: e.target.value })}>
              <option value="">All classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>

        <label>Title cha Mada
          <input required value={note.title} onChange={(e) => setNote({ ...note, title: e.target.value })} placeholder="Mf. Utangulizi wa Mifumo ya Kompyuta" />
        </label>

        <label>Short Summary (optional)
          <input value={note.summary || ''} onChange={(e) => setNote({ ...note, summary: e.target.value })} placeholder="Description mafupi yatakayoonekana kwenye orodha" />
        </label>

        <label>Description ya Kina (In-depth Notes)
          <textarea
            rows="16"
            required
            value={note.content || ''}
            onChange={(e) => setNote({ ...note, content: e.target.value })}
            placeholder="Write detailed notes here... Use # for main heading, ## for subheading, and * for bullet lists."
            style={{ lineHeight: 1.6, fontFamily: 'inherit' }}
          />
        </label>

        <label className="check">
          <input type="checkbox" checked={note.published} onChange={(e) => setNote({ ...note, published: e.target.checked })} />
          Published (students wanaweza kusoma)
        </label>

        <div className="actions">
          <span className="spacer" />
          <button className="btn">Save Notes</button>
        </div>
      </form>

      {msg && <div className="toast">{msg}</div>}
    </>
  )
}








