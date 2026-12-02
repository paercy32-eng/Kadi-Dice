'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Dashboard() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data } = await supabase
        .from('profiles')
        .select('full_name, balance')
        .eq('id', user.id)
        .single();
        
      if (data) setProfile(data);
      setLoading(false);
    };
    
    fetchProfile();
  }, [router, supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', minHeight: '100vh' }}>Loading...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <p style={{ color: '#9ca3af', fontSize: '0.8rem', margin: 0 }}>Welcome back,</p>
          <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0, color: '#fff' }}>
            {profile?.full_name || 'Player'}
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
          <button style={{ background: '#a855f7', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', flex: 1 }}>Recharge</button>
          <button style={{ background: 'transparent', color: '#a855f7', border: '1px solid #a855f7', padding: '10px 20px', borderRadius: '8px', fontWeight: 'bold', flex: 1 }}>Withdraw</button>
        </div>
      </div>

      {/* Games */}
      <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.3rem', marginBottom: '15px' }}>Select Game</h3>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        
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
    </div>
  );
}
