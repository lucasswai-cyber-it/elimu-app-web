import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export default function ScreenGuard({ children }) {
  const [obscured, setObscured] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [watermarkText, setWatermarkText] = useState('ELIMU APP PROTECTED');

  useEffect(() => {
    let isMounted = true;

    const checkUserRole = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const user = authData?.user;

      if (!user) {
        if (isMounted) setIsAdmin(false);
        return;
      }

      if (isMounted) {
        setWatermarkText(`${user.email} • ELIMU APP`);
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      const adminStatus =
        profile?.role?.toLowerCase() === 'admin' ||
        user.user_metadata?.role?.toLowerCase() === 'admin';

      if (isMounted) {
        setIsAdmin(adminStatus);
      }
    };

    checkUserRole();

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      checkUserRole();
    });

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (isAdmin) {
      document.body.classList.add('admin-unrestricted');
      setObscured(false);
      return;
    } else {
      document.body.classList.remove('admin-unrestricted');
    }

    const triggerShield = (duration = 2500) => {
      setObscured(true);
      setTimeout(() => setObscured(false), duration);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'PrintScreen') {
        e.preventDefault();
        if (navigator.clipboard) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        triggerShield(3000);
      }

      if (
        (e.ctrlKey || e.metaKey) &&
        ['p', 's', 'c', 'u', 'i', 'j'].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
        triggerShield(1500);
      }

      if ((e.metaKey || e.key === 'Meta') && e.shiftKey) {
        triggerShield(3000);
      }

      if (e.key === 'F12') {
        e.preventDefault();
        triggerShield(1500);
      }
    };

    const handleKeyUp = (e) => {
      if (e.key === 'PrintScreen') {
        if (navigator.clipboard) {
          navigator.clipboard.writeText('').catch(() => {});
        }
        triggerShield(3000);
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setObscured(true);
      } else {
        setTimeout(() => setObscured(false), 600);
      }
    };

    const handleWindowBlur = () => {
      setObscured(true);
    };

    const handleWindowFocus = () => {
      setTimeout(() => setObscured(false), 400);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <div className="screen-guard-wrapper" style={{ userSelect: 'none', WebkitUserSelect: 'none' }}>
      {obscured && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: '#000000',
            color: '#ffffff',
            zIndex: 999999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: '24px',
          }}
        >
          <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '8px' }}>
            Screen Capture Protected
          </h2>
          <p style={{ fontSize: '14px', color: '#cbd5e1' }}>
            Screenshots, copying, and screen recording are restricted on Elimu App.
          </p>
        </div>
      )}

      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 99990,
          overflow: 'hidden',
          opacity: 0.045,
          display: 'flex',
          flexWrap: 'wrap',
          gap: '60px',
          padding: '20px',
          transform: 'rotate(-24deg) scale(1.2)',
          fontSize: '13px',
          fontWeight: '700',
          color: '#0f172a',
        }}
      >
        {Array.from({ length: 24 }).map((_, idx) => (
          <span key={idx} style={{ whiteSpace: 'nowrap' }}>
            {watermarkText}
          </span>
        ))}
      </div>

      {children}
    </div>
  );
}
