'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function MatatuArena() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [userBalance, setUserBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Custom UI States
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedLeague, setSelectedLeague] = useState<any>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  
  // Game States
  const [playing, setPlaying] = useState(false);
  const [gameResult, setGameResult] = useState<any>(null);
  const [visibleMatches, setVisibleMatches] = useState<any[]>([]);
  const [showGameModal, setShowGameModal] = useState(false);

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const mediaQuery = window.matchMedia("(orientation: portrait)");
    const handleOrientationChange = (e: MediaQueryListEvent | MediaQueryList) => setIsPortrait(e.matches);
    handleOrientationChange(mediaQuery);
    if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', handleOrientationChange);

    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      // Get Balance
      const { data: profile } = await supabase.from('profiles').select('balance').eq('id', user.id).single();
      if (profile) setUserBalance(Number(profile.balance));

      // Get Leagues
      const { data } = await supabase.from('leagues').select('*').eq('game_type', 'Matatu').order('league_number', { ascending: true });
      if (data) setLeagues(data);
      setLoading(false);
    };
    fetchData();

    return () => {
      if (mediaQuery.removeEventListener) mediaQuery.removeEventListener('change', handleOrientationChange);
    };
  }, [router, supabase]);

  const handlePlayClick = (league: any) => {
    setErrorMsg('');
    if (userBalance < league.entry_fee) {
      setErrorMsg(`Insufficient balance. You need ${league.entry_fee.toLocaleString()} UGX to enter League ${league.league_number}.`);
      return;
    }
    setSelectedLeague(league);
    setShowConfirm(true);
  };

  const confirmEntry = async () => {
    setShowConfirm(false);
    if (!selectedLeague) return;
    
    setPlaying(true);
    setShowGameModal(true);
    setVisibleMatches([]);
    setGameResult(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const res = await fetch('/api/play/matatu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id })
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setGameResult(data);
      
      // Animate the matches appearing one by one
      let matchIndex = 0;
      const interval = setInterval(() => {
        setVisibleMatches(prev => [...prev, data.matchHistory[matchIndex]]);
        matchIndex++;
        if (matchIndex >= data.matchHistory.length) {
          clearInterval(interval);
          setPlaying(false);
        }
      }, 2000); // 2 seconds per match
      
    } catch (error: any) {
      setErrorMsg(error.message);
      setShowGameModal(false);
      setPlaying(false);
    }
  };

  if (isPortrait) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0d0b14', color: 'white', textAlign: 'center', padding: '20px' }}>
        <h2 style={{ color: '#a855f7' }}>Please Rotate Your Phone</h2>
        <p style={{ color: '#9ca3af' }}>Turn your phone sideways to play.</p>
      </div>
    );
  }

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', height: '100vh' }}>Loading...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      {/* Header & Balance */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', margin: 0 }}>Matatu Leagues</h1>
        </div>
        <div style={{ background: '#1e1b2e', padding: '8px 16px', borderRadius: '12px', border: '1px solid #a855f7' }}>
          <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Balance: </span>
          <span style={{ fontWeight: 'bold', color: '#fbbf24' }}>{userBalance.toLocaleString()} UGX</span>
        </div>
      </div>

      {/* Custom Error Banner */}
      {errorMsg && (
        <div style={{ backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid #ef4444', padding: '15px', borderRadius: '8px', color: '#ef4444', textAlign: 'center', marginBottom: '20px', fontWeight: 'bold' }}>
          {errorMsg}
        </div>
      )}

      {/* Leagues Grid */}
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
            <button onClick={() => handlePlayClick(league)} disabled={playing} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: playing ? '#4c1d95' : '#a855f7', color: 'white', fontWeight: 'bold', cursor: playing ? 'not-allowed' : 'pointer' }}>
              Play League {league.league_number}
            </button>
          </div>
        ))}
      </div>

      {/* ENTRY CONFIRMATION MODAL */}
      {showConfirm && selectedLeague && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
          <div style={{ backgroundColor: '#1e1b2e', border: '1px solid #a855f7', borderRadius: '16px', padding: '30px 20px', width: '100%', maxWidth: '350px', textAlign: 'center' }}>
            <h3 style={{ fontFamily: 'Playfair Display, serif', color: '#fff', fontSize: '1.4rem', marginBottom: '10px' }}>Enter League {selectedLeague.league_number}?</h3>
            <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: '20px' }}>It will cost you <strong style={{ color: '#fbbf24' }}>{selectedLeague.entry_fee.toLocaleString()} UGX</strong>.</p>
            
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => setShowConfirm(false)} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: '1px solid #ef4444', background: 'transparent', color: '#ef4444', fontWeight: 'bold' }}>Cancel</button>
              <button onClick={confirmEntry} style={{ flex: 1, padding: '12px', borderRadius: '8px', border: 'none', background: '#a855f7', color: 'white', fontWeight: 'bold' }}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      {/* LIVE GAME SIMULATION MODAL */}
      {showGameModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(13, 11, 20, 0.95)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '20px' }}>
          
          <h2 style={{ fontFamily: 'Playfair Display, serif', color: '#a855f7', fontSize: '2rem', marginBottom: '20px' }}>
            {playing ? 'Matches in Progress...' : 'Tournament Finished'}
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', maxWidth: '400px', maxHeight: '50vh', overflowY: 'auto', paddingBottom: '20px' }}>
            {visibleMatches.map((match: any, index: number) => (
              <div key={index} style={{ backgroundColor: '#1e1b2e', border: '1px solid #333', padding: '15px', borderRadius: '12px', animation: 'slideIn 0.3s ease-out' }}>
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#9ca3af' }}>Match {match.round}</p>
                <p style={{ margin: '5px 0 0 0', fontSize: '1rem', color: match.userSurvived ? '#10b981' : '#ef4444', fontWeight: 'bold' }}>
                  {match.userSurvived ? `You won! ${match.loser} eliminated.` : `You lost! You are eliminated.`}
                </p>
              </div>
            ))}
          </div>

          {!playing && gameResult && (
            <div style={{ marginTop: '20px', textAlign: 'center', animation: 'slideIn 0.5s' }}>
              <h3 style={{ color: gameResult.userAlive ? '#fbbf24' : '#ef4444', fontSize: '1.5rem', marginBottom: '10px' }}>
                {gameResult.userAlive ? '🏆 YOU WON THE LEAGUE! 🏆' : 'Better luck next time.'}
              </h3>
              <p style={{ fontSize: '1.2rem', color: 'white', marginBottom: '20px' }}>
                Total Winnings: <strong>{gameResult.totalWinnings.toLocaleString()} UGX</strong>
              </p>
              <button onClick={() => { setShowGameModal(false); router.refresh(); }} style={{ padding: '15px 40px', borderRadius: '30px', border: 'none', background: '#a855f7', color: 'white', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}>
                Collect & Return
              </button>
            </div>
          )}

          <style>{`@keyframes slideIn { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }`}</style>
        </div>
      )}

    </div>
  );
}