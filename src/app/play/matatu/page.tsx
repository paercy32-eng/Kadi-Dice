'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function MatatuArena() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    // 🚨 ROTATION LOGIC: Try to lock to landscape
    const lockOrientation = async () => {
      try {
        if (screen.orientation && screen.orientation.lock) {
          await screen.orientation.lock('landscape');
        }
      } catch (error) {
        console.log("Orientation lock not supported.");
      }
    };
    lockOrientation();

    // Fallback: Check if they are physically holding it in portrait
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', checkOrientation);
    checkOrientation();

    // Fetch the leagues from the database
    const fetchLeagues = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      const { data } = await supabase
        .from('leagues')
        .select('*')
        .eq('game_type', 'Matatu')
        .order('league_number', { ascending: true });
      
      if (data) setLeagues(data);
      setLoading(false);
    };
    fetchLeagues();

    return () => window.removeEventListener('resize', checkOrientation);
  }, [router, supabase]);

  // If they are in portrait, show this overlay
  if (isPortrait) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0d0b14', color: 'white', textAlign: 'center', padding: '20px' }}>
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2" style={{ marginBottom: '20px', animation: 'spin 2s linear infinite' }}>
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
        </svg>
        <h2 style={{ fontFamily: 'Playfair Display, serif', color: '#a855f7' }}>Please Rotate Your Phone</h2>
        <p style={{ color: '#9ca3af' }}>For the best gaming experience, turn your phone sideways.</p>
        <style>{`@keyframes spin { 100% { transform: rotate(90deg); } }`}</style>
      </div>
    );
  }

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', height: '100vh' }}>Loading Arenas...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', color: '#fff', margin: 0 }}>Matatu Leagues</h1>
      </div>

      {/* Leagues List */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
        {leagues.map((league) => (
          <div key={league.id} style={{ background: '#1e1b2e', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ color: '#a855f7', fontSize: '1.2rem', margin: 0 }}>League {league.league_number}</h3>
              <span style={{ fontSize: '0.8rem', background: 'rgba(251, 191, 36, 0.2)', color: '#fbbf24', padding: '4px 8px', borderRadius: '8px', fontWeight: 'bold' }}>
                {league.max_players} Players
              </span>
            </div>

            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Entry Fee:</span>
                <span style={{ color: '#fff', fontWeight: 'bold' }}>{league.entry_fee.toLocaleString()} UGX</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Matches:</span>
                <span style={{ color: '#fff', fontWeight: 'bold' }}>{league.total_matches}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Final Prize:</span>
                <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>{league.final_prize.toLocaleString()} UGX</span>
              </div>
            </div>

            <button 
              onClick={() => alert('Matchmaking coming soon!')} // We will link this to the game logic next
              style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: '#a855f7', color: 'white', fontWeight: 'bold', cursor: 'pointer' }}
            >
              Play League {league.league_number}
            </button>

          </div>
        ))}
      </div>
    </div>
  );
}
