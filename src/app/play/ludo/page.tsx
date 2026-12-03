'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function LudoArena() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Game states
  const [playing, setPlaying] = useState(false);
  const [gameResult, setGameResult] = useState<any>(null);
  const [currentRound, setCurrentRound] = useState(0);
  const [showModal, setShowModal] = useState(false);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    // 🚨 ROTATION LOGIC (FIXED WITH 'as any')
    const lockOrientation = async () => {
      try {
        if (screen.orientation && (screen.orientation as any).lock) {
          await (screen.orientation as any).lock('landscape');
        }
      } catch (error) { console.log("Orientation lock not supported."); }
    };
    lockOrientation();

    const checkOrientation = () => setIsPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', checkOrientation);
    checkOrientation();

    const fetchLeagues = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      // Fetch Ludo leagues specifically
      const { data } = await supabase.from('leagues').select('*').eq('game_type', 'Ludo').order('league_number', { ascending: true });
      if (data) setLeagues(data);
      setLoading(false);
    };
    fetchLeagues();

    return () => window.removeEventListener('resize', checkOrientation);
  }, [router, supabase]);

  const playGame = async (league: any) => {
    if (!confirm(`Enter Ludo League ${league.league_number} for ${league.entry_fee.toLocaleString()} UGX?`)) return;
    
    setPlaying(true);
    setShowModal(true);
    setCurrentRound(0);
    setGameResult(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const res = await fetch('/api/play/ludo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: league.id, userId: user?.id })
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setGameResult(data);
      animateRounds(data.matchHistory);
      
    } catch (error: any) {
      alert(error.message);
      setShowModal(false);
      setPlaying(false);
    }
  };

  const animateRounds = (history: any[]) => {
    let index = 0;
    const interval = setInterval(() => {
      setCurrentRound(index);
      index++;
      if (index >= history.length) {
        clearInterval(interval);
        setPlaying(false);
      }
    }, 1500); 
  };

  if (isPortrait) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0d0b14', color: 'white', textAlign: 'center', padding: '20px' }}>
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2" style={{ marginBottom: '20px', animation: 'spin 2s linear infinite' }}>
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
        </svg>
        <h2 style={{ color: '#fbbf24' }}>Please Rotate Your Phone</h2>
        <p style={{ color: '#9ca3af' }}>Turn your phone sideways to play.</p>
        <style>{`@keyframes spin { 100% { transform: rotate(90deg); } }`}</style>
      </div>
    );
  }

  if (loading) return <div style={{ color: '#fbbf24', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', height: '100vh' }}>Loading Arenas...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', color: '#fbbf24', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', margin: 0, color: '#fbbf24' }}>Ludo Dice Leagues</h1>
      </div>

      {/* Leagues List */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
        {leagues.map((league) => (
          <div key={league.id} style={{ background: '#1e1b2e', border: '1px solid rgba(251, 191, 36, 0.3)', borderRadius: '16px', padding: '20px', display: 'flex', flexDirection: 'column' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
              <h3 style={{ color: '#fbbf24', fontSize: '1.2rem', margin: 0 }}>League {league.league_number}</h3>
              <span style={{ fontSize: '0.8rem', background: 'rgba(168, 85, 247, 0.2)', color: '#a855f7', padding: '4px 8px', borderRadius: '8px', fontWeight: 'bold' }}>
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
                <span style={{ color: '#a855f7', fontWeight: 'bold' }}>{league.final_prize.toLocaleString()} UGX</span>
              </div>
            </div>

            <button 
              onClick={() => playGame(league)} 
              disabled={playing}
              style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: playing ? '#b45309' : '#fbbf24', color: 'black', fontWeight: 'bold', cursor: playing ? 'not-allowed' : 'pointer' }}
            >
              {playing ? 'Rolling...' : `Play League ${league.league_number}`}
            </button>

          </div>
        ))}
      </div>

      {/* Game Simulation Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(13, 11, 20, 0.95)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
          
          <h2 style={{ fontFamily: 'Playfair Display, serif', color: '#fbbf24', fontSize: '2rem', marginBottom: '20px' }}>
            {playing ? 'Rolling the Dice...' : 'Game Over'}
          </h2>

          {gameResult && gameResult.matchHistory.slice(0, currentRound + 1).map((match: any, index: number) => (
            <div key={index} style={{ backgroundColor: '#1e1b2e', border: '1px solid #333', padding: '15px', borderRadius: '12px', marginBottom: '10px', width: '100%', maxWidth: '400px', animation: 'fadeIn 0.5s' }}>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#9ca3af' }}>Match {match.round}</p>
              <p style={{ margin: '5px 0 0 0', fontSize: '1rem', color: match.userSurvived ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>
                {match.loser} was eliminated!
              </p>
              {match.userSurvived && <p style={{ margin: '5px 0 0 0', fontSize: '0.8rem', color: '#fbbf24' }}>You rolled a winning number!</p>}
            </div>
          ))}

          {!playing && gameResult && (
            <div style={{ marginTop: '20px', textAlign: 'center', animation: 'fadeIn 1s' }}>
              <h3 style={{ color: gameResult.userAlive ? '#fbbf24' : '#ef4444', fontSize: '1.5rem', marginBottom: '10px' }}>
                {gameResult.userAlive ? '🏆 YOU WON THE LEAGUE! 🏆' : 'You were eliminated.'}
              </h3>
              <p style={{ fontSize: '1.2rem', color: 'white', marginBottom: '20px' }}>
                Total Winnings: <strong>{gameResult.totalWinnings.toLocaleString()} UGX</strong>
              </p>
              <button onClick={() => { setShowModal(false); router.refresh(); }} style={{ padding: '15px 40px', borderRadius: '30px', border: 'none', background: '#fbbf24', color: 'black', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}>
                Collect & Return
              </button>
            </div>
          )}

          <style>{`@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
        </div>
      )}

    </div>
  );
}