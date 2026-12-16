import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function AnnouncementsBanner({ isAdmin }) {
  const [announcements, setAnnouncements] = useState([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [posting, setPosting] = useState(false);

  const fetchAnnouncements = async () => {
    const { data } = await supabase
      .from('announcements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(3);
    if (data) setAnnouncements(data);
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setPosting(true);
    const { data: auth } = await supabase.auth.getUser();
    await supabase.from('announcements').insert({
      title: title.trim(),
      message: message.trim(),
      created_by: auth?.user?.id || null,
    });
    setTitle('');
    setMessage('');
    setShowForm(false);
    setPosting(false);
    fetchAnnouncements();
  };

  const handleDelete = async (id) => {
    await supabase.from('announcements').delete().eq('id', id);
    fetchAnnouncements();
  };

  if (!isAdmin && announcements.length === 0) return null;

  return (
    <div style={{ marginBottom: '20px', padding: '16px', borderRadius: '12px', border: '1px solid #bfdbfe', backgroundColor: '#eff6ff' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: '700', color: '#1e3a8a', textTransform: 'uppercase' }}>
          Academic Announcements
        </h3>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            style={{ padding: '6px 12px', borderRadius: '8px', backgroundColor: '#1d4ed8', color: '#fff', border: 'none', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
          >
            {showForm ? 'Cancel' : '+ New Announcement'}
          </button>
        )}
      </div>

      {isAdmin && showForm && (
        <form onSubmit={handlePost} style={{ marginBottom: '12px', padding: '12px', borderRadius: '8px', backgroundColor: '#fff', border: '1px solid #dbeafe' }}>
          <input
            type="text"
            placeholder="Announcement title (e.g., Networking Quiz Deadline)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ width: '100%', padding: '8px', marginBottom: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' }}
            required
          />
          <textarea
            rows="2"
            placeholder="Write announcement details for students..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            style={{ width: '100%', padding: '8px', marginBottom: '8px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '14px' }}
            required
          />
          <button
            type="submit"
            disabled={posting}
            style={{ padding: '6px 14px', borderRadius: '6px', backgroundColor: '#1d4ed8', color: '#fff', border: 'none', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
          >
            {posting ? 'Publishing...' : 'Publish Announcement'}
          </button>
        </form>
      )}

      {announcements.length === 0 ? (
        <p style={{ margin: 0, fontSize: '13px', color: '#475569' }}>No announcements published yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {announcements.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', padding: '10px 12px', borderRadius: '8px', backgroundColor: '#fff', border: '1px solid #dbeafe' }}>
              <div>
                <p style={{ margin: 0, fontSize: '14px', fontWeight: '600', color: '#0f172a' }}>{item.title}</p>
                <p style={{ margin: '4px 0', fontSize: '13px', color: '#334155' }}>{item.message}</p>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>{new Date(item.created_at).toLocaleDateString()}</span>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  style={{ background: 'none', border: 'none', color: '#dc2626', fontSize: '12px', fontWeight: '600', cursor: 'pointer' }}
                >
                  Delete
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
