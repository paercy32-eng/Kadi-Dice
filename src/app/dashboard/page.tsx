'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [userName, setUserName] = useState('Player');
  const [loading, setLoading] = useState(true);
  
  // Custom Notification State
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('full_name, balance')
        .eq('id', user.id)
        .maybeSingle();
        
      if (error) {
        setToast({ message: `Error: ${error.message}`, type: 'error' });
      } else if (!data) {
        setToast({ message: `No profile found.`, type: 'error' });
      } else {
        setProfile(data);
        setUserName(data.full_name || user.user_metadata?.full_name || 'Player');
      }
      
      setLoading(false);

      // Auto-hide toast after 3 seconds
      setTimeout(() => setToast(null), 3000);
    };
    
    fetchProfile();
  }, [router, supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', minHeight: '100vh' }}>Loading...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px', paddingBottom: '40px', position: 'relative', overflow: 'hidden' }}>
      
      {/* CUSTOM TOAST NOTIFICATION */}
      {toast && (
        <div style={{
          position: 'fixed',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: toast.type === 'success' ? 'rgba(16, 185, 129, 0.95)' : 'rgba(239, 68, 68, 0.95)',
          color: 'white',
          padding: '12px 24px',
          borderRadius: '30px',
          fontWeight: 'bold',
          fontSize: '0.9rem',
          boxShadow: '0 4px 15px rgba(0,0,0,0.3)',
          zIndex: 9999,
          animation: 'slideDown 0.3s ease-out',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          {toast.type === 'success' ? (
             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          ) : (
             <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          )}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <p style={{ color: '#9ca3af', fontSize: '0.8rem', margin: 0 }}>Welcome back,</p>
          <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0, color: '#fff', textTransform: 'capitalize' }}>
            {userName}
          </h2>
        </div>
        <button onClick={handleLogout} style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'pointer' }}>
          Logout
        </button>
      </div>

      {/* Wallet Card */}
      <div style={{ 
        background: 'linear-gradient(135deg, #1e1b2e, #0d0b14)',
        border: '1px solid #a855f7',
        borderRadius: '20px',
        padding: '25px',
        textAlign: 'center',
        marginBottom: '30px',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: '0 10px 30px rgba(168, 85, 247, 0.15)'
      }}>
        <div style={{ position: 'absolute', top: '-50px', left: '50%', transform: 'translateX(-50%)', width: '150px', height: '150px', background: '#a855f7', filter: 'blur(70px)', opacity: 0.3 }}></div>
        
        <p style={{ color: '#9ca3af', fontSize: '0.9rem', margin: '0 0 10px 0', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Balance</p>
        <h1 style={{ fontSize: '3rem', fontFamily: 'Playfair Display, serif', color: '#fbbf24', margin: '0 0 20px 0' }}>
          <span style={{ fontSize: '1.5rem' }}>UGX</span> {Number(profile?.balance || 0).toLocaleString()}
        </h1>
        
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
          <button onClick={() => router.push('/deposit')} style={{ background: '#a855f7', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', flex: 1 }}>Recharge</button>
          <button onClick={() => router.push('/withdraw')} style={{ background: 'transparent', color: '#a855f7', border: '1px solid #a855f7', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', flex: 1 }}>Withdraw</button>
        </div>

        {/* 🚨 NEW: Transaction History Button */}
        <button 
          onClick={() => router.push('/history')} 
          style={{ width: '100%', marginTop: '15px', padding: '12px', borderRadius: '8px', border: '1px solid #333', background: 'transparent', color: '#9ca3af', fontWeight: 'bold', fontSize: '0.9rem', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          View Transaction History
        </button>
      </div>

      {/* Games */}
      <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.3rem', marginBottom: '15px' }}>Select Game</h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '30px' }}>
        
        {/* Matatu */}
        <button 
          onClick={() => router.push('/play/matatu')}
          style={{ 
            display: 'flex', alignItems: 'center', gap: '15px', background: '#1e1b2e', 
            border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '16px', padding: '20px', 
            cursor: 'pointer', textAlign: 'left', width: '100%'
          }}
        >
          <div style={{ width: '60px', height: '60px', borderRadius: '12px', background: 'linear-gradient(135deg, #a855f7, #4c1d95)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
          </div>
          <div style={{ flex: 1 }}>
            <h4 style={{ margin: '0 0 5px 0', color: 'white', fontSize: '1.2rem' }}>Matatu</h4>
            <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.8rem' }}>Play the classic card game</p>
          </div>
          <div style={{ color: '#a855f7', fontSize: '1.5rem' }}>›</div>
        </button>

        {/* Ludo */}
        <button 
          onClick={() => router.push('/play/ludo')}
          style={{ 
            display: 'flex', alignItems: 'center', gap: '15px', background: '#1e1b2e', 
            border: '1px solid rgba(251, 191, 36, 0.3)', borderRadius: '16px', padding: '20px', 
            cursor: 'pointer', textAlign: 'left', width: '100%'
          }}
        >
          <div style={{ width: '60px', height: '60px', borderRadius: '12px', background: 'linear-gradient(135deg, #fbbf24, #b45309)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
             <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><circle cx="15.5" cy="15.5" r="1.5"></circle><circle cx="15.5" cy="8.5" r="1.5"></circle><circle cx="8.5" cy="15.5" r="1.5"></circle></svg>
          </div>
          <div style={{ flex: 1 }}>
            <h4 style={{ margin: '0 0 5px 0', color: 'white', fontSize: '1.2rem' }}>Ludo Dice</h4>
            <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.8rem' }}>Roll and race to win</p>
          </div>
          <div style={{ color: '#fbbf24', fontSize: '1.5rem' }}>›</div>
        </button>

      </div>

      {/* Community & Support Section */}
      <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.3rem', marginBottom: '15px' }}>Community & Support</h3>
      
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
        
        <a 
          href="https://t.me/+KyQ3Jwjh2aw1NWE0" target="_blank" rel="noopener noreferrer"
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#1e1b2e', border: '1px solid #a855f7', borderRadius: '16px', padding: '20px', textDecoration: 'none', color: 'white' }}
        >
          <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'rgba(168, 85, 247, 0.2)', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '10px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#a855f7"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/></svg>
          </div>
          <span style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Join Group</span>
          <span style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: '5px', textAlign: 'center' }}>Updates & Announcements</span>
        </a>

        <a 
          href="https://t.me/aaaaa565800" target="_blank" rel="noopener noreferrer"
          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#1e1b2e', border: '1px solid #fbbf24', borderRadius: '16px', padding: '20px', textDecoration: 'none', color: 'white' }}
        >
          <div style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'rgba(251, 191, 36, 0.2)', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '10px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#fbbf24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z"/></svg>
          </div>
          <span style={{ fontSize: '0.9rem', fontWeight: 'bold' }}>Customer Service</span>
          <span style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: '5px', textAlign: 'center' }}>Need help? Chat with us</span>
        </a>

      </div>

      {/* Styles for the toast animation */}
      <style>{`
        @keyframes slideDown {
          from { opacity: 0; transform: translate(-50%, -20px); }
          to { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </div>
  );
        }
