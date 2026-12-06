'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

// --- CARD TYPES & HELPERS ---
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const BOT_NAMES = ['Alex', 'Sarah', 'John', 'Emma', 'David', 'Lisa', 'Michael', 'Chloe'];

type CardType = { suit: string; rank: string; id: string };

const createDeck = () => {
  let deck: CardType[] = [];
  SUITS.forEach(suit => RANKS.forEach(rank => deck.push({ suit, rank, id: Math.random().toString() })));
  return deck.sort(() => Math.random() - 0.5);
};

export default function MatatuGame() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [userBalance, setUserBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Custom UI States
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedLeague, setSelectedLeague] = useState<any>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  
  // --- GAME ENGINE STATE ---
  const [gameState, setGameState] = useState<'lobby' | 'playing' | 'gameover'>('lobby');
  const [deck, setDeck] = useState<CardType[]>([]);
  const [discard, setDiscard] = useState<CardType[]>([]);
  const [hands, setHands] = useState<CardType[][]>([]); // [0] = User, [1-4] = Bots
  const [botNames, setBotNames] = useState<string[]>([]);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [cutSuit, setCutSuit] = useState('');
  const [drawPenalty, setDrawPenalty] = useState(0);
  const [winnerMsg, setWinnerMsg] = useState('');
  const [showSuitPicker, setShowSuitPicker] = useState(false);

  const supabase = createClient();
  const router = useRouter();
  const winAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialize Audio
    winAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3');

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
      // 1. Deduct Fee via API
      const { data: { user } } = await supabase.auth.getUser();
      const res = await fetch('/api/play/matatu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id, action: 'enter' })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      // 2. Setup Game & Deal Cards
      const newDeck = createDeck();
      const newHands = [];
      for (let i = 0; i < 5; i++) {
        newHands.push(newDeck.splice(0, 7)); // Deal 7 cards to 5 players
      }
      const firstDiscard = newDeck.pop()!;
      
      // 3. Pick Random Bot Names
      const shuffledNames = [...BOT_NAMES].sort(() => 0.5 - Math.random()).slice(0, 4);

      setDeck(newDeck);
      setHands(newHands);
      setBotNames(shuffledNames);
      setDiscard([firstDiscard]);
      setCutSuit(firstDiscard.suit);
      setCurrentTurn(0);
      setDrawPenalty(0);
      setGameState('playing');
      setUserBalance(prev => prev - selectedLeague.entry_fee);

    } catch (error: any) {
      setErrorMsg(error.message);
    }
  };

  // --- GAME LOGIC ---
  const isValidMove = (card: CardType, topCard: CardType) => {
    if (drawPenalty > 0) return card.rank === '2'; // Only 2s can be played against a 2
    if (card.suit === 'A' || card.rank === 'A') return true; // Ace is always playable
    if (card.suit === topCard.suit) return true;
    if (card.rank === topCard.rank) return true;
    if (card.rank === '7' && card.suit === cutSuit) return true; // Cut card
    return false;
  };

  const handlePlayCard = (card: CardType, playerIndex: number) => {
    if (playerIndex !== currentTurn) return;

    const topCard = discard[discard.length - 1];

    if (!isValidMove(card, topCard)) {
      if (playerIndex === 0) setErrorMsg("Invalid move. Match the suit or rank.");
      return;
    }

    setErrorMsg('');
    
    // Remove from hand & Add to discard
    const newHands = [...hands];
    newHands[playerIndex] = newHands[playerIndex].filter(c => c.id !== card.id);
    setHands(newHands);
    setDiscard(prev => [...prev, card]);

    // Handle Special Cards
    let nextTurn = (currentTurn + 1) % 5;
    let extraTurn = false;

    if (card.rank === 'A') {
        if (playerIndex === 0) {
            setShowSuitPicker(true);
            return; // Wait for user to pick suit
        } else {
            setCutSuit(SUITS[Math.floor(Math.random() * 4)]); // Bot picks random suit
        }
    }

    if (card.rank === '2') setDrawPenalty(prev => prev + 2);
    if (card.rank === '8' || card.rank === 'J') extraTurn = true;
    
    // Check for Cut
    if (card.rank === '7' && card.suit === cutSuit) {
        endGame("CUT! Round Ended", playerIndex);
        return;
    }

    // Check Win
    if (newHands[playerIndex].length === 0) {
        endGame(playerIndex === 0 ? "YOU WON!" : `${botNames[playerIndex - 1]} Won!`, playerIndex);
        return;
    }

    setCurrentTurn(extraTurn ? playerIndex : nextTurn);
  };

  const drawCard = () => {
    if (currentTurn !== 0) return;
    
    let currentDeck = [...deck];
    let currentDiscard = [...discard];

    // RESHUFFLE MECHANIC
    if (currentDeck.length === 0) {
      const topCard = currentDiscard.pop()!;
      currentDeck = currentDiscard.sort(() => Math.random() - 0.5); // Reshuffle
      currentDiscard = [topCard]; // Keep top card
    }

    const drawnCard = currentDeck.pop()!;
    const newHands = [...hands];
    newHands[0].push(drawnCard);
    
    // If draw penalty, apply it
    if (drawPenalty > 0) {
      for(let i=0; i<drawPenalty-1; i++) newHands[0].push(currentDeck.pop()!);
      setDrawPenalty(0);
    }

    setDeck(currentDeck);
    setDiscard(currentDiscard);
    setHands(newHands);
    setCurrentTurn(1); // Pass turn to Bot 1
  };

  const endGame = async (msg: string, winnerIndex: number) => {
    setWinnerMsg(msg);
    setGameState('gameover');
    
    // Play Sound if User Wins
    if (winnerIndex === 0 && winAudioRef.current) {
      winAudioRef.current.play().catch(e => console.log("Audio play blocked", e));
    }
    
    // Pay out if user won
    if (winnerIndex === 0) {
        const { data: { user } } = await supabase.auth.getUser();
        await fetch('/api/play/matatu', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id, action: 'win', prize: selectedLeague.final_prize })
        });
        setUserBalance(prev => prev + selectedLeague.final_prize);
    }
  };

  // --- BOT AI ---
  useEffect(() => {
    if (gameState === 'playing' && currentTurn > 0) {
      const timer = setTimeout(() => {
        const botHand = hands[currentTurn];
        const topCard = discard[discard.length - 1];
        
        const validCards = botHand.filter(c => isValidMove(c, topCard));
        
        if (validCards.length > 0) {
          handlePlayCard(validCards[0], currentTurn);
        } else {
          // Bot draws
          let currentDeck = [...deck];
          if (currentDeck.length === 0) {
             const top = discard[discard.length - 1];
             currentDeck = discard.slice(0, -1).sort(() => Math.random() - 0.5);
             setDiscard([top]);
          }
          const newHands = [...hands];
          newHands[currentTurn].push(currentDeck.pop()!);
          setDeck(currentDeck);
          setHands(newHands);
          setCurrentTurn((currentTurn + 1) % 5);
        }
      }, 1500); // 1.5s delay for realism
      return () => clearTimeout(timer);
    }
  }, [currentTurn, gameState, hands, deck, discard]);

  const selectSuit = (suit: string) => {
    setCutSuit(suit);
    setShowSuitPicker(false);
    
    // Check if playing the Ace won the game
    if (hands[0].length === 0) {
        endGame("YOU WON!", 0);
    } else {
        setCurrentTurn(1); // Pass to next after playing Ace
    }
  };

  if (isPortrait) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#0d0b14', color: 'white' }}>Please rotate your phone.</div>;
  }

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', height: '100vh' }}>Loading...</div>;

  // --- UI RENDERING ---
  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '10px', display: 'flex', flexDirection: 'column' }}>
      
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
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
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
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          
          {/* Top Bots */}
          <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '20px' }}>
            {[1, 2, 3, 4].map(idx => (
              <div key={idx} style={{ textAlign: 'center', opacity: currentTurn === idx ? 1 : 0.5 }}>
                <div style={{ width: '40px', height: '60px', background: '#1e1b2e', border: '1px solid #333', borderRadius: '4px', margin: '0 auto 5px auto', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                  {hands[idx]?.length || 0}
                </div>
                <span style={{ fontSize: '0.7rem', color: '#fbbf24', fontWeight: 'bold' }}>{botNames[idx - 1]}</span>
              </div>
            ))}
          </div>

          {/* Center Play Area */}
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '20px' }}>
            <div onClick={drawCard} style={{ width: '70px', height: '100px', background: '#1e1b2e', border: '2px dashed #a855f7', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer' }}>
              <span style={{ fontSize: '0.8rem', color: '#a855f7' }}>Draw</span>
            </div>
            
            {discard.length > 0 && (
              <div style={{ width: '70px', height: '100px', background: 'white', color: discard[discard.length - 1].suit === '♥' || discard[discard.length - 1].suit === '♦' ? 'red' : 'black', borderRadius: '8px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', boxShadow: '0 4px 10px rgba(0,0,0,0.5)' }}>
                <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{discard[discard.length - 1].rank}</span>
                <span style={{ fontSize: '2rem' }}>{discard[discard.length - 1].suit}</span>
              </div>
            )}
          </div>

          {/* User Hand */}
          <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '20px', opacity: currentTurn === 0 ? 1 : 0.5 }}>
            {hands[0]?.map(card => (
              <div 
                key={card.id} 
                onClick={() => handlePlayCard(card, 0)}
                style={{ 
                  minWidth: '60px', height: '90px', background: 'white', 
                  color: card.suit === '♥' || card.suit === '♦' ? 'red' : 'black', 
                  borderRadius: '8px', display: 'flex', flexDirection: 'column', 
                  justifyContent: 'center', alignItems: 'center', cursor: 'pointer',
                  border: isValidMove(card, discard[discard.length - 1]) ? '3px solid #10b981' : '1px solid #ccc'
                }}
              >
                <span style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>{card.rank}</span>
                <span style={{ fontSize: '1.5rem' }}>{card.suit}</span>
              </div>
            ))}
          </div>
          
          {errorMsg && <div style={{ color: '#ef4444', textAlign: 'center', marginBottom: '10px' }}>{errorMsg}</div>}
          <div style={{ textAlign: 'center', fontSize: '0.8rem', color: '#9ca3af' }}>Cut Suit: {cutSuit}</div>
        </div>
      )}

      {/* GAME OVER MODAL */}
      {gameState === 'gameover' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.9)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ background: '#1e1b2e', padding: '30px', borderRadius: '16px', textAlign: 'center' }}>
            <h2 style={{ color: winnerMsg === "YOU WON!" ? '#fbbf24' : '#ef4444', fontSize: '2rem' }}>{winnerMsg}</h2>
            <button onClick={() => window.location.reload()} style={{ marginTop: '20px', padding: '10px 20px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '8px' }}>Return to Lobby</button>
          </div>
        </div>
      )}

      {/* SUIT PICKER MODAL */}
      {showSuitPicker && (
         <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '16px', display: 'flex', gap: '15px' }}>
              {SUITS.map(suit => (
                 <div key={suit} onClick={() => selectSuit(suit)} style={{ width: '50px', height: '50px', background: 'white', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '2rem', color: suit === '♥' || suit === '♦' ? 'red' : 'black', cursor: 'pointer' }}>
                   {suit}
                 </div>
              ))}
            </div>
         </div>
      )}
    </div>
  );
  }
