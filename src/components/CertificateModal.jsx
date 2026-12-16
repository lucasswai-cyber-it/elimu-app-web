export default function CertificateModal({ studentName, courseTitle, scorePercent, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.65)', padding: '1rem' }}>
      <div style={{ width: '100%', maxWidth: '640px', borderRadius: '16px', backgroundColor: '#ffffff', padding: '1.5rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.2)' }}>
        <div
          id="certificate-sheet"
          style={{ border: '4px double #1e293b', padding: '2rem', textAlign: 'center', backgroundColor: '#f8fafc', borderRadius: '8px' }}
        >
          <p style={{ margin: 0, fontSize: '0.75rem', fontWeight: '700', letterSpacing: '0.12em', textTransform: 'uppercase', color: '#64748b' }}>
            Elimu App Academic Platform
          </p>
          <h1 style={{ margin: '0.5rem 0 0', fontSize: '1.75rem', fontFamily: 'Georgia, serif', color: '#0f172a' }}>
            Certificate of Completion
          </h1>
          <p style={{ margin: '1.25rem 0 0', fontSize: '0.9rem', color: '#475569' }}>This is to certify that</p>
          <p style={{ margin: '0.4rem 0', fontSize: '1.35rem', fontWeight: '700', color: '#1e3a8a', textDecoration: 'underline' }}>
            {studentName || 'Registered Student'}
          </p>
          <p style={{ margin: '1rem 0 0', fontSize: '0.9rem', color: '#475569' }}>
            has successfully completed the academic assessment for
          </p>
          <p style={{ margin: '0.35rem 0 0', fontSize: '1.15rem', fontWeight: '700', color: '#0f172a' }}>
            {courseTitle || 'Course Assessment'}
          </p>
          <p style={{ margin: '0.85rem 0 0', fontSize: '0.95rem', fontWeight: '700', color: '#0f5132' }}>
            Final Score Achieved: {scorePercent}%
          </p>
          <div style={{ marginTop: '2rem', paddingTop: '0.75rem', borderTop: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#64748b' }}>
            <span>Date: {new Date().toLocaleDateString()}</span>
            <span>Verified Digital Record</span>
          </div>
        </div>

        <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <button type="button" className="btn ghost sm" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn sm" onClick={() => window.print()}>
            Print / Save as PDF
          </button>
        </div>
      </div>
    </div>
  );
}
