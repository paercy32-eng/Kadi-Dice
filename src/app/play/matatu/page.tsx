'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

// --- CARD TYPES & HELPERS ---
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', 'JOKER'];
const BOT_NAMES = ['Alex', 'Sarah', 'John', 'Emma', 'David', 'Lisa', 'Michael', 'Chloe'];

const LEAGUE_BACKGROUNDS: { [key: number]: string } = {
  1: 'linear-gradient(135deg, #0f5132, #052e16)', // Green felt
  2: 'linear-gradient(135deg, #1e3a8a, #172554)', // Blue felt
  3: 'linear-gradient(135deg, #7f1d1d, #450a0a)', // Red felt
  4: 'linear-gradient(135deg, #4c1d95, #2e1065)', // Purple felt
  5: 'linear-gradient(135deg, #78350f, #431407)', // Brown/Gold felt
  6: 'linear-gradient(135deg, #000000, #1f2937)', // VIP Black felt
};

type CardType = { suit: string; rank: string; id: string };

const createDeck = () => {
  let deck: CardType[] = [];
  SUITS.forEach(suit => RANKS.filter(r => r !== 'JOKER').forEach(rank => deck.push({ suit, rank, id: Math.random().toString() })));
  deck.push({ suit: 'WILD', rank: 'JOKER', id: Math.random().toString() });
  deck.push({ suit: 'WILD', rank: 'JOKER', id: Math.random().toString() });
  return deck.sort(() => Math.random() - 0.5);
};

export default function MatatuGame() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [userBalance, setUserBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedLeague, setSelectedLeague] = useState<any>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'gameover'>('lobby');
  const [deck, setDeck] = useState<CardType[]>([]);
  const [discard, setDiscard] = useState<CardType[]>([]);
  const [hands, setHands] = useState<CardType[][]>([]); 
  const [botNames, setBotNames] = useState<string[]>([]);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [direction, setDirection] = useState(1); 
  const [cutSuit, setCutSuit] = useState('');
  const [drawPenalty, setDrawPenalty] = useState(0);
  const [winnerMsg, setWinnerMsg] = useState('');
  const [showSuitPicker, setShowSuitPicker] = useState(false);

  const supabase = createClient();
  const router = useRouter();

  // --- AUDIO REFS ---
  const playAudioRef = useRef<HTMLAudioElement | null>(null);
  const drawAudioRef = useRef<HTMLAudioElement | null>(null);
  const specialAudioRef = useRef<HTMLAudioElement | null>(null);
  const winAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialize Sounds
    playAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3'); // Card swish
    drawAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/1114/1114-preview.mp3'); // Pop
    specialAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3'); // Buzzer
    winAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3'); // Victory chime

    const mediaQuery = window.matchMedia("(orientation: portrait)");
    const handleOrientationChange = (e: MediaQueryListEvent | MediaQueryList) => setIsPortrait(e.matches);
    handleOrientationChange(mediaQuery);
    if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', handleOrientationChange);

    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const { data: profile } = await supabase.from('profiles').select('balance').eq('id', user.id).single();
      if (profile) setUserBalance(Number(profile.balance));

      const { data } = await supabase.from('leagues').select('*').eq('game_type', 'Matatu').order('league_number', { ascending: true });
      if (data) setLeagues(data);
      setLoading(false);
    };
    fetchData();

    return () => { if (mediaQuery.removeEventListener) mediaQuery.removeEventListener('change', handleOrientationChange); };
  }, [router, supabase]);

  const playSound = (audioRef: React.RefObject<HTMLAudioElement | null>) => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => console.log("Audio play blocked", e));
    }
  };

  const handlePlayClick = (league: any) => {
    setErrorMsg('');
    if (userBalance < league.entry_fee) {
      setErrorMsg(`Insufficient balance. You need ${league.entry_fee.toLocaleString()} UGX to enter.`);
      return;
    }
    setSelectedLeague(league);
    setShowConfirm(true);
  };

  const startGame = async () => {
    setShowConfirm(false);
    if (!selectedLeague) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      const res = await fetch('/api/play/matatu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id, action: 'enter' })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      const newDeck = createDeck();
      const newHands = [];
      for (let i = 0; i < 5; i++) {
        newHands.push(newDeck.splice(0, 7)); 
      }
      const firstDiscard = newDeck.pop()!;
      
      const shuffledNames = [...BOT_NAMES].sort(() => 0.5 - Math.random()).slice(0, 4);

      setDeck(newDeck);
      setHands(newHands);
      setBotNames(shuffledNames);
      setDiscard([firstDiscard]);
      setCutSuit(firstDiscard.suit === 'WILD' ? '♠' : firstDiscard.suit);
      setCurrentTurn(0);
      setDirection(1);
      setDrawPenalty(0);
      setGameState('playing');
      setUserBalance(prev => prev - selectedLeague.entry_fee);
      
      playSound(playAudioRef);

    } catch (error: any) {
      setErrorMsg(error.message);
    }
  };

  const isValidMove = (card: CardType, topCard: CardType) => {
    if (card.rank === 'JOKER') return true;
    if (drawPenalty > 0) return card.rank === '2' || card.rank === '3' || card.rank === 'JOKER';
    if (card.suit === 'A' || card.rank === 'A') return true; 
    if (card.suit === topCard.suit) return true;
    if (card.rank === topCard.rank) return true;
    if (card.rank === '7' && card.suit === cutSuit) return true; 
    return false;
  };

  const handlePlayCard = (card: CardType, playerIndex: number) => {
    if (playerIndex !== currentTurn) return;

    const topCard = discard[discard.length - 1];

    if (!isValidMove(card, topCard)) {
      if (playerIndex === 0) setErrorMsg("Invalid move. Match suit/rank, or stack a 2/3/Joker.");
      return;
    }

    setErrorMsg('');
    
    // Play Sound
    if (card.rank === '2' || card.rank === '3' || card.rank === '8' || card.rank === 'J' || card.rank === 'JOKER') {
      playSound(specialAudioRef);
    } else {
      playSound(playAudioRef);
    }

    const newHands = [...hands];
    newHands[playerIndex] = newHands[playerIndex].filter(c => c.id !== card.id);
    setHands(newHands);
    setDiscard(prev => [...prev, card]);

    let step = 1;
    let newDirection = direction;
    let newPenalty = drawPenalty;

    if (card.rank === 'J') {
        newDirection = direction * -1;
        setDirection(newDirection);
    } else if (card.rank === '8') {
        step = 2; 
    }

    if (card.rank === '2') newPenalty += 2;
    if (card.rank === '3') newPenalty += 3;
    if (card.rank === 'JOKER') newPenalty += 5;
    
    setDrawPenalty(newPenalty);

    if (card.rank === 'A') {
        if (playerIndex === 0) {
            setShowSuitPicker(true);
            return; 
        } else {
            setCutSuit(SUITS[Math.floor(Math.random() * 4)]); 
        }
    }
    
    if (card.rank === '7' && card.suit === cutSuit) {
        endGame("CUT! Round Ended", playerIndex);
        return;
    }

    if (newHands[playerIndex].length === 0) {
        endGame(playerIndex === 0 ? "YOU WON!" : `${botNames[playerIndex - 1]} Won!`, playerIndex);
        return;
    }

    let nextTurn = (playerIndex + (step * newDirection) + 5) % 5;
    setCurrentTurn(nextTurn);
  };

  const drawCard = () => {
    if (currentTurn !== 0) return;
    
    playSound(drawAudioRef);

    let currentDeck = [...deck];
    let currentDiscard = [...discard];

    if (currentDeck.length < (drawPenalty > 0 ? drawPenalty : 1)) {
      const topCard = currentDiscard.pop()!;
      currentDeck = currentDiscard.sort(() => Math.random() - 0.5); 
      currentDiscard = [topCard]; 
    }

    const newHands = [...hands];
    let cardsToDraw = drawPenalty > 0 ? drawPenalty : 1;

    for (let i = 0; i < cardsToDraw; i++) {
        if (currentDeck.length === 0) break;
        newHands[0].push(currentDeck.pop()!);
    }

    setDeck(currentDeck);
    setDiscard(currentDiscard);
    setHands(newHands);
    setDrawPenalty(0);
    setCurrentTurn((0 + direction + 5) % 5);
  };

  const endGame = async (msg: string, winnerIndex: number) => {
    setWinnerMsg(msg);
    setGameState('gameover');
    
    if (winnerIndex === 0) {
      playSound(winAudioRef);
      
      const { data: { user } } = await supabase.auth.getUser();
      await fetch('/api/play/matatu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id, action: 'win', prize: selectedLeague.final_prize })
      });
      setUserBalance(prev => prev + selectedLeague.final_prize);
    }
  };

  useEffect(() => {
    if (gameState === 'playing' && currentTurn > 0) {
      const timer = setTimeout(() => {
        const botHand = hands[currentTurn];
        const topCard = discard[discard.length - 1];
        
        const validCards = botHand.filter(c => isValidMove(c, topCard));
        
        if (validCards.length > 0) {
          handlePlayCard(validCards[0], currentTurn);
        } else {
          playSound(drawAudioRef);
          
          let currentDeck = [...deck];
          if (currentDeck.length < (drawPenalty > 0 ? drawPenalty : 1)) {
             const top = discard[discard.length - 1];
             currentDeck = discard.slice(0, -1).sort(() => Math.random() - 0.5);
             setDiscard([top]);
          }
          
          const newHands = [...hands];
          let cardsToDraw = drawPenalty > 0 ? drawPenalty : 1;
          for (let i = 0; i < cardsToDraw; i++) {
             if (currentDeck.length === 0) break;
             newHands[currentTurn].push(currentDeck.pop()!);
          }
          
          setDeck(currentDeck);
          setHands(newHands);
          setDrawPenalty(0);
          
          let step = 1; 
          let nextTurn = (currentTurn + (step * direction) + 5) % 5;
          setCurrentTurn(nextTurn);
        }
      }, 1500); 
      return () => clearTimeout(timer);
    }
  }, [currentTurn, gameState, hands, deck, discard, drawPenalty, direction]);

  const selectSuit = (suit: string) => {
    setCutSuit(suit);
    setShowSuitPicker(false);
    
    if (hands[0].length === 0) {
        endGame("YOU WON!", 0);
    } else {
        setCurrentTurn((0 + direction + 5) % 5); 
    }
  };

  if (isPortrait) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0d0b14', color: 'white' }}>Please rotate your phone.</div>;
  }

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', height: '100vh' }}>Loading...</div>;

  const currentBg = selectedLeague ? LEAGUE_BACKGROUNDS[selectedLeague.league_number] : '#0d0b14';

  return (
    <div style={{ backgroundColor: gameState === 'playing' ? currentBg : '#0d0b14', minHeight: '100vh', color: 'white', padding: '10px', display: 'flex', flexDirection: 'column', transition: 'background 0.5s ease' }}>
      
      {/* LOBBY UI */}
      {gameState === 'lobby' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0 }}>Matatu Leagues</h1>
            <div style={{ background: '#1e1b2e', padding: '8px 16px', borderRadius: '12px', border: '1px solid #a855f7' }}>
              <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>{userBalance.toLocaleString()} UGX</span>
            </div>
          </div>
          {errorMsg && <div style={{ color: '#ef4444', textAlign: 'center', marginBottom: '10px' }}>{errorMsg}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            {leagues.map((league) => (
              <div key={league.id} style={{ background: '#1e1b2e', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '16px', padding: '15px' }}>
                <h3 style={{ color: '#a855f7', margin: '0 0 10px 0' }}>League {league.league_number}</h3>
                <p style={{ margin: '0 0 5px 0', fontSize: '0.8rem' }}>Entry: {league.entry_fee.toLocaleString()} UGX</p>
                <p style={{ margin: '0 0 15px 0', fontSize: '0.8rem', color: '#fbbf24' }}>Prize: {league.final_prize.toLocaleString()} UGX</p>
                <button onClick={() => handlePlayClick(league)} style={{ width: '100%', padding: '10px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>Play</button>
              </div>
            ))}
          </div>
        </>
      )}

      {/* CONFIRM MODAL */}
      {showConfirm && selectedLeague && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50 }}>
          <div style={{ background: '#1e1b2e', padding: '30px', borderRadius: '16px', textAlign: 'center' }}>
            <h3>Enter League {selectedLeague.league_number}?</h3>
            <p>Cost: {selectedLeague.entry_fee.toLocaleString()} UGX</p>
            <button onClick={startGame} style={{ padding: '10px 20px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '8px', marginRight: '10px' }}>Confirm</button>
            <button onClick={() => setShowConfirm(false)} style={{ padding: '10px 20px', background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '8px' }}>Cancel</button>
          </div>
        </div>
      )}

      {/* GAME ARENA */}
      {gameState === 'playing' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
          
          <div style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 10 }}>
            {direction === -1 && <div style={{ background: 'rgba(168, 85, 247, 0.8)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold' }}>🔄 Reversed</div>}
            {drawPenalty > 0 && <div style={{ background: 'rgba(239, 68, 68, 0.9)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold', marginTop: '5px' }}>🚨 Draw {drawPenalty}!</div>}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '20px', marginTop: '30px' }}>
            {[1, 2, 3, 4].map(idx => (
              <div key={idx} style={{ textAlign: 'center', opacity: currentTurn === idx ? 1 : 0.5, transform: currentTurn === idx ? 'scale(1.1)' : 'scale(1)', transition: '0.3s' }}>
                <div style={{ width: '40px', height: '60px', background: '#1e1b2e', border: '1px solid #333', borderRadius: '4px', margin: '0 auto 5px auto', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  {hands[idx]?.length || 0}
                </div>
                <span style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: 'bold' }}>{botNames[idx - 1]}</span>
              </div>
            ))}
          </div>

          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '30px' }}>
            <div onClick={drawCard} style={{ position: 'relative', width: '70px', height: '100px', cursor: 'pointer' }}>
              <div style={{ position: 'absolute', top: '2px', left: '2px', width: '100%', height: '100%', background: '#1e1b2e', borderRadius: '6px', border: '1px solid #333' }}></div>
              <div style={{ position: 'absolute', top: '4px', left: '4px', width: '100%', height: '100%', background: '#1e1b2e', borderRadius: '6px', border: '1px solid #333' }}></div>
              <div style={{ position: 'absolute', top: '6px', left: '6px', width: '100%', height: '100%', background: 'linear-gradient(135deg, #a855f7, #4c1d95)', borderRadius: '6px', border: '2px solid #fff', display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '2px 2px 5px rgba(0,0,0,0.5)' }}>
                <span style={{ fontSize: '0.7rem', color: 'white', fontWeight: 'bold' }}>DRAW</span>
              </div>
            </div>
            
            {discard.length > 0 && (
              <div style={{ width: '70px', height: '100px', background: discard[discard.length - 1].rank === 'JOKER' ? 'linear-gradient(45deg, #000, #a855f7)' : 'white', color: discard[discard.length - 1].suit === '♥' || discard[discard.length - 1].suit === '♦' ? 'red' : 'black', borderRadius: '6px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.5)', border: '1px solid #ccc', position: 'relative' }}>
                {discard[discard.length - 1].rank === 'JOKER' ? (
                  <span style={{ fontSize: '2rem', color: 'white' }}>🃏</span>
                ) : (
                  <>
                    <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{discard[discard.length - 1].rank}</span>
                    <span style={{ fontSize: '2rem' }}>{discard[discard.length - 1].suit}</span>
                  </>
                )}
                <div style={{ position: 'absolute', bottom: '2px', right: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>
                  {cutSuit}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '20px', opacity: currentTurn === 0 ? 1 : 0.6 }}>
            {hands[0]?.map(card => (
              <div 
                key={card.id} 
                onClick={() => handlePlayCard(card, 0)}
                style={{ 
                  minWidth: '60px', height: '90px', 
                  background: card.rank === 'JOKER' ? 'linear-gradient(45deg, #000, #a855f7)' : 'white', 
                  color: card.suit === '♥' || card.suit === '♦' ? 'red' : 'black', 
                  borderRadius: '8px', display: 'flex', flexDirection: 'column', 
                  justifyContent: 'center', alignItems: 'center', cursor: 'pointer',
                  border: isValidMove(card, discard[discard.length - 1]) ? '3px solid #10b981' : '1px solid #ccc',
                  boxShadow: '2px 2px 5px rgba(0,0,0,0.3)'
                }}
              >
                {card.rank === 'JOKER' ? (
                  <span style={{ fontSize: '2rem', color: 'white' }}>🃏</span>
                ) : (
                  <>
                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{card.rank}</span>
                    <span style={{ fontSize: '1.5rem' }}>{card.suit}</span>
                  </>
                )}
              </div>
            ))}
          </div>
          
          {errorMsg && <div style={{ color: '#ef4444', textAlign: 'center', marginBottom: '10px', background: 'rgba(0,0,0,0.5)', padding: '5px', borderRadius: '5px' }}>{errorMsg}</div>}
        </div>
      )}

      {gameState === 'gameover' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50 }}>
          <div style={{ background: '#1e1b2e', padding: '30px', borderRadius: '16px', textAlign: 'center', border: '2px solid #fbbf24' }}>
            <h2 style={{ color: winnerMsg === "YOU WON!" ? '#fbbf24' : '#ef4444', fontSize: '2rem' }}>{winnerMsg}</h2>
            <button onClick={() => window.location.reload()} style={{ marginTop: '20px', padding: '12px 30px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>Return to Lobby</button>
          </div>
        </div>
      )}

      {showSuitPicker && (
         <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50 }}>
            <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <h3 style={{ marginTop: 0, marginBottom: '15px', color: 'white' }}>Choose Next Suit</h3>
              <div style={{ display: 'flex', gap: '15px' }}>
                {SUITS.map(suit => (
                   <div key={suit} onClick={() => selectSuit(suit)} style={{ width: '50px', height: '50px', background: 'white', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '2rem', color: suit === '♥' || suit === '♦' ? 'red' : 'black', cursor: 'pointer' }}>
                     {suit}
                   </div>
                ))}
              </div>
            </div>
         </div>
      )}
    </div>
  );
}