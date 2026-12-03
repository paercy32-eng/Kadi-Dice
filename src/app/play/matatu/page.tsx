'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function MatatuArena() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  
  // Game states
  const [playing, setPlaying] = useState(false);
  const [gameResult, setGameResult] = useState<any>(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [showModal, setShowModal] = useState(false);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const lockOrientation = async () => {
      try {
        if (screen.orientation && (screen.orientation as any).lock) {
          await (screen.orientation as any).lock('landscape');
        }
      } catch (error) { console.log("Orientation lock not supported."); }
    };
    lockOrientation();

    const mediaQuery = window.matchMedia("(orientation: portrait)");
    const handleOrientationChange = (e: MediaQueryListEvent | MediaQueryList) => setIsPortrait(e.matches);
    handleOrientationChange(mediaQuery);
    if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', handleOrientationChange);
    else mediaQuery.addListener(handleOrientationChange);

    const fetchLeagues = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          router.push('/login');
          return;
        }

        // 🚨 DEBUGGING: Log the query result
        const { data, error } = await supabase
          .from('leagues')
          .select('*')
          .eq('game_type', 'Matatu')
          .order('league_number', { ascending: true });
        
        console.log("Fetched Leagues:", data);
        console.log("Fetch Error:", error);

        if (error) throw error;
        if (data) setLeagues(data);
        
      } catch (err: any) {
        console.error("Database Error:", err.message);
        setErrorMsg(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchLeagues();

    return () => {
      if (mediaQuery.removeEventListener) mediaQuery.removeEventListener('change', handleOrientationChange);
      else mediaQuery.removeListener(handleOrientationChange);
    };
  }, [router, supabase]);

  const playGame = async (league: any) => {
    if (!confirm(`Enter League ${league.league_number} for ${league.entry_fee.toLocaleString()} UGX?`)) return;
    setPlaying(true); setShowModal(true); setCurrentRound(0); setGameResult(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const res = await fetch('/api/play/matatu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: league.id, userId: user?.id })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setGameResult(data);
      animateRounds(data.matchHistory);
    } catch (error: any) {
      alert(error.message); setShowModal(false); setPlaying(false);
    }
  };

  const animateRounds = (history: any[]) => {
    let index = 0;
    const interval = setInterval(() => {
      setCurrentRound(index); index++;
      if (index >= history.length) { clearInterval(interval); setPlaying(false); }
    }, 1500); 
  };

  if (isPortrait) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0d0b14', color: 'white', textAlign: 'center', padding: '20px' }}>
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2" style={{ marginBottom: '20px' }}>
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
        </svg>
        <h2 style={{ color: '#a855f7' }}>Please Rotate Your Phone</h2>
        <p style={{ color: '#9ca3af' }}>Turn your phone sideways to play.</p>
      </div>
    );
  }

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', height: '100vh' }}>Loading Arenas...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', margin: 0 }}>Matatu Leagues</h1>
      </div>

      {/* 🚨 SHOW ERROR OR EMPTY STATE */}
      {errorMsg && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', padding: '15px', borderRadius: '8px', color: '#ef4444', textAlign: 'center', marginBottom: '20px' }}>
          <p style={{ margin: 0, fontWeight: 'bold' }}>Database Error:</p>
          <p style={{ margin: '5px 0 0 0', fontSize: '0.9rem' }}>{errorMsg}</p>
        </div>
      )}

      {!errorMsg && leagues.length === 0 && (
        <div style={{ textAlign: 'center', padding: '40px', color: '#9ca3af' }}>
          <p>No leagues found in the database.</p>
          <p style={{ fontSize: '0.8rem' }}>Please make sure you ran the SQL insert script.</p>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
        {leagues.map((league) => (
          <div key={league.id} style={{ background: '#1e1b2e', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ color: '#a855f7', fontSize: '1.2rem', margin: 0 }}>League {league.league_number}</h3>
              <span style={{ fontSize: '0.8rem', background: 'rgba(251, 191, 36, 0.2)', color: '#fbbf24', padding: '4px 8px', borderRadius: '8px', fontWeight: 'bold' }}>{league.max_players} Players</span>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Entry Fee:</span>
                <span style={{ color: '#fff', fontWeight: 'bold' }}>{league.entry_fee.toLocaleString()} UGX</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                <span style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Final Prize:</span>
                <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>{league.final_prize.toLocaleString()} UGX</span>
              </div>
            </div>
            <button onClick={() => playGame(league)} disabled={playing} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: playing ? '#4c1d95' : '#a855f7', color: 'white', fontWeight: 'bold', cursor: playing ? 'not-allowed' : 'pointer' }}>
              {playing ? 'Playing...' : `Play League ${league.league_number}`}
            </button>
          </div>
        ))}
      </div>

      {/* Modal remains the same */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(13, 11, 20, 0.95)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
          <h2 style={{ fontFamily: 'Playfair Display, serif', color: '#a855f7', fontSize: '2rem', marginBottom: '20px' }}>
            {playing ? 'Simulating Matches...' : 'Game Over'}
          </h2>
          {gameResult && gameResult.matchHistory.slice(0, currentRound + 1).map((match: any, index: number) => (
            <div key={index} style={{ backgroundColor: '#1e1b2e', border: '1px solid #333', padding: '15px', borderRadius: '12px', marginBottom: '10px', width: '100%', maxWidth: '400px', animation: 'fadeIn 0.5s' }}>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#9ca3af' }}>Match {match.round}</p>
              <p style={{ margin: '5px 0 0 0', fontSize: '1rem', color: match.userSurvived ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>
                {match.loser} was eliminated!
              </p>
            </div>
          ))}
          {!playing && gameResult && (
            <div style={{ marginTop: '20px', textAlign: 'center', animation: 'fadeIn 1s' }}>
              <h3 style={{ color: gameResult.userAlive ? '#fbbf24' : '#ef4444', fontSize: '1.5rem', marginBottom: '10px' }}>
                {gameResult.userAlive ? '🏆 YOU WON THE LEAGUE! 🏆' : 'You were eliminated.'}
              </h3>
              <p style={{ fontSize: '1.2rem', color: 'white', marginBottom: '20px' }}>Total Winnings: <strong>{gameResult.totalWinnings.toLocaleString()} UGX</strong></p>
              <button onClick={() => { setShowModal(false); router.refresh(); }} style={{ padding: '15px 40px', borderRadius: '30px', border: 'none', background: '#a855f7', color: 'white', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}>Collect & Return</button>
            </div>
          )}
          <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
        </div>
      )}

    </div>
  );
}