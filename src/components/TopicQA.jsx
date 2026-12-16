import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function TopicQA({ noteId }) {
  const [comments, setComments] = useState([]);
  const [content, setContent] = useState('');
  const [userProfile, setUserProfile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadComments = async () => {
    if (!noteId) return;
    const { data } = await supabase
      .from('note_comments')
      .select('*')
      .eq('note_id', noteId)
      .order('created_at', { ascending: true });
    if (data) setComments(data);
  };

  useEffect(() => {
    loadComments();
    supabase.auth.getUser().then(async ({ data }) => {
      if (data?.user) {
        const { data: prof } = await supabase
          .from('profiles')
          .select('full_name, name, role')
          .eq('id', data.user.id)
          .maybeSingle();
        setUserProfile({
          id: data.user.id,
          name: prof?.full_name || prof?.name || data.user.email.split('@')[0],
          role: prof?.role || 'student',
        });
      }
    });
  }, [noteId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim() || !userProfile || !noteId) return;
    setSubmitting(true);
    await supabase.from('note_comments').insert({
      note_id: noteId,
      user_id: userProfile.id,
      author_name: userProfile.name,
      author_role: userProfile.role,
      content: content.trim(),
    });
    setContent('');
    setSubmitting(false);
    loadComments();
  };

  const handleDelete = async (commentId) => {
    await supabase.from('note_comments').delete().eq('id', commentId);
    loadComments();
  };

  if (!noteId) return null;

  return (
    <div style={{ marginTop: '2rem', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
      <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem', color: '#111827' }}>
        Topic Q&A & Discussion
      </h3>
      <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#6b7280' }}>
        Ask a question or share clarification points regarding this module.
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        <input
          type="text"
          placeholder="Type your question or answer here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          style={{ flex: 1, minWidth: '200px', padding: '0.55rem 0.75rem', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '0.9rem' }}
          required
        />
        <button type="submit" className="btn sm" disabled={submitting}>
          {submitting ? 'Posting...' : 'Post Question'}
        </button>
      </form>

      {comments.length === 0 ? (
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#6b7280', fontStyle: 'italic' }}>
          No questions posted yet. Be the first to start a discussion!
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {comments.map((c) => (
            <div key={c.id} style={{ padding: '0.75rem', borderRadius: '8px', border: '1px solid #e5e7eb', backgroundColor: '#ffffff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <strong style={{ fontSize: '0.85rem', color: '#111827' }}>{c.author_name}</strong>
                  {c.author_role?.toLowerCase() === 'admin' && (
                    <span style={{ padding: '2px 6px', borderRadius: '4px', backgroundColor: '#dbeafe', color: '#1e40af', fontSize: '0.7rem', fontWeight: '700', textTransform: 'uppercase' }}>
                      Instructor
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                    {new Date(c.created_at).toLocaleDateString()}
                  </span>
                  {(userProfile?.id === c.user_id || userProfile?.role?.toLowerCase() === 'admin') && (
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '0.75rem', cursor: 'pointer', padding: 0 }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
              <p style={{ margin: '0.4rem 0 0', fontSize: '0.9rem', color: '#374151' }}>{c.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
