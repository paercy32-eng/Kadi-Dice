'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

// --- CONSTANTS & HELPERS ---
const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const PLAYER_NAMES = ['Kevin_99', 'Sarah_K', 'John_D', 'Emma_W', 'Alex_M', 'Chloe_B', 'David_L', 'Lisa_G'];
const AVATAR_SEEDS = ['Felix', 'Aneka', 'Max', 'Jocelyn', 'Leo', 'Mia', 'Jack', 'Lily'];

const LEAGUE_IMAGES = {
  1: 'https://images.unsplash.com/photo-1596838132731-3301c3fd4317?q=80&w=400&auto=format&fit=crop', // Cards
  2: 'https://images.unsplash.com/photo-1606167668584-78701c57f13d?q=80&w=400&auto=format&fit=crop', // Chips
  3: 'https://images.unsplash.com/photo-1518895312238-7d8bff00ca16?q=80&w=400&auto=format&fit=crop', // Casino
  4: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?q=80&w=400&auto=format&fit=crop', // Neon
  5: 'https://images.unsplash.com/photo-1552820728-8b83bb6b773f?q=80&w=400&auto=format&fit=crop', // Gold
  6: 'https://images.unsplash.com/photo-1582213782179-e0d53f98f2ca?q=80&w=400&auto=format&fit=crop'  // VIP
};

const RED_JOKER_IMG = 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/87/Playing_card_joker_hearts.svg/240px-Playing_card_joker_hearts.svg.png';
const BLACK_JOKER_IMG = 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Playing_card_joker_clubs.svg/240px-Playing_card_joker_clubs.svg.png';

type CardType = { suit: string; rank: string; id: string; isRedJoker?: boolean };

const createDeck = () => {
  let deck: CardType[] = [];
  SUITS.forEach(suit => RANKS.forEach(rank => deck.push({ suit, rank, id: Math.random().toString() })));
  deck.push({ suit: 'WILD', rank: 'JOKER', id: Math.random().toString(), isRedJoker: true });
  deck.push({ suit: 'WILD', rank: 'JOKER', id: Math.random().toString(), isRedJoker: false });
  return deck.sort(() => Math.random() - 0.5);
};

const calculatePoints = (hand: CardType[]) => {
    let points = 0;
    hand.forEach(c => {
        if (c.rank === 'JOKER') points += 20;
        else if (c.rank === 'A') points += 15;
        else if (['K', 'Q', 'J'].includes(c.rank)) points += 10;
        else if (c.rank === '2') points += 20;
        else points += parseInt(c.rank);
    });
    return points;
};

const PlayingCard = ({ card, isPlayable, onClick, index, style }: { card: CardType, isPlayable?: boolean, onClick?: () => void, index: number, style?: React.CSSProperties }) => {
  const isRed = card.suit === '♥' || card.suit === '♦' || card.isRedJoker;
  
  if (card.rank === 'JOKER') {
    return (
      <div onClick={onClick} style={{ width: '70px', height: '105px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '2px 4px 10px rgba(0,0,0,0.5)', border: isPlayable ? '3px solid #10b981' : '1px solid #ccc', cursor: onClick ? 'pointer' : 'default', overflow: 'hidden', position: 'relative', ...style }}>
        <img src={card.isRedJoker ? RED_JOKER_IMG : BLACK_JOKER_IMG} alt="Joker" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </div>
    );
  }

  return (
    <div onClick={onClick} style={{ width: '70px', height: '105px', backgroundColor: 'white', borderRadius: '8px', boxShadow: '2px 4px 10px rgba(0,0,0,0.5)', border: isPlayable ? '3px solid #10b981' : '1px solid #ccc', cursor: onClick ? 'pointer' : 'default', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '5px', position: 'relative', marginLeft: index > 0 ? '-25px' : '0', transition: 'transform 0.2s', transform: isPlayable ? 'translateY(-10px)' : 'none', zIndex: index, color: isRed ? '#ef4444' : '#000', fontWeight: 'bold', ...style }}>
      <div style={{ fontSize: '1rem', lineHeight: '1' }}>{card.rank}</div>
      <div style={{ fontSize: '1rem', lineHeight: '1', alignSelf: 'flex-start' }}>{card.suit}</div>
      <div style={{ fontSize: '2.5rem', alignSelf: 'center', opacity: 0.8 }}>{card.suit}</div>
      <div style={{ fontSize: '1rem', lineHeight: '1', alignSelf: 'flex-end', transform: 'rotate(180deg)' }}>{card.rank}</div>
    </div>
  );
};

export default function MatatuGame() {
  const [isPortrait, setIsPortrait] = useState(false);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedLeague, setSelectedLeague] = useState<any>(null);
  
  // Game Flow States
  const [gameState, setGameState] = useState<'lobby' | 'league_view' | 'avatar_select' | 'matchmaking' | 'playing' | 'match_won' | 'eliminated' | 'league_won'>('lobby');
  const [matchNumber, setMatchNumber] = useState(1);
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  
  // Game Engine State
  const [deck, setDeck] = useState<CardType[]>([]);
  const [discard, setDiscard] = useState<CardType[]>([]);
  const [hands, setHands] = useState<CardType[][]>([]); 
  const [cutCard, setCutCard] = useState<CardType | null>(null); 
  const [playersOut, setPlayersOut] = useState<boolean[]>([false, false, false, false, false]); 
  const [botNames, setBotNames] = useState<string[]>([]);
  
  const [currentTurn, setCurrentTurn] = useState(0);
  const [direction, setDirection] = useState(1); 
  const [drawPenalty, setDrawPenalty] = useState(0);
  const [showSuitPicker, setShowSuitPicker] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60); 

  const supabase = createClient();
  const router = useRouter();

  const playAudioRef = useRef<HTMLAudioElement | null>(null);
  const drawAudioRef = useRef<HTMLAudioElement | null>(null);
  const specialAudioRef = useRef<HTMLAudioElement | null>(null);
  const winAudioRef = useRef<HTMLAudioElement | null>(null);
  const loseAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    playAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3'); 
    drawAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/1114/1114-preview.mp3'); 
    specialAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3'); 
    winAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3'); 
    loseAudioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3');

    const mediaQuery = window.matchMedia("(orientation: portrait)");
    const handleOrientationChange = (e: MediaQueryListEvent | MediaQueryList) => setIsPortrait(e.matches);
    handleOrientationChange(mediaQuery);
    if (mediaQuery.addEventListener) mediaQuery.addEventListener('change', handleOrientationChange);

    const fetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');
      
      const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (profileData) setProfile(profileData);

      const { data } = await supabase.from('leagues').select('*').eq('game_type', 'Matatu').order('league_number', { ascending: true });
      if (data) setLeagues(data);
      setLoading(false);
    };
    fetchData();

    return () => { if (mediaQuery.removeEventListener) mediaQuery.removeEventListener('change', handleOrientationChange); };
  }, [router, supabase]);

  // --- TURN TIMER ---
  useEffect(() => {
    if (gameState !== 'playing' || currentTurn !== 0 || playersOut[0]) return;
    
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          drawCard(); 
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentTurn, gameState, playersOut]);

  const playSound = (audioRef: React.RefObject<HTMLAudioElement | null>) => {
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(e => console.log("Audio blocked", e));
    }
  };

  const handleLeagueClick = (league: any) => {
    setErrorMsg('');
    setSelectedLeague(league);
    
    // 🚨 RULE: Check if user has deposited enough to enter
    if (Number(profile?.total_deposited || 0) < Number(league.entry_fee)) {
      setErrorMsg(`You must have an approved deposit of at least ${league.entry_fee.toLocaleString()} UGX to enter this league.`);
      return;
    }

    if (Number(profile?.balance || 0) < Number(league.entry_fee)) {
      setErrorMsg(`Insufficient balance. You need ${league.entry_fee.toLocaleString()} UGX.`);
      return;
    }

    setGameState('league_view');
  };

  const startMatchmaking = () => {
    setGameState('avatar_select');
  };

  const confirmAvatar = (seed: string) => {
    setSelectedAvatar(seed);
    setGameState('matchmaking');
    
    // Simulate finding real players
    setTimeout(() => {
      // Pick 4 random names
      const shuffled = [...PLAYER_NAMES].sort(() => 0.5 - Math.random());
      setBotNames(shuffled.slice(0, 4));
      
      // Deduct fee and start match
      deductEntryFeeAndPlay();
    }, 3500); // 3.5 seconds of "searching"
  };

  const deductEntryFeeAndPlay = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const res = await fetch('/api/play/matatu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id, action: 'enter' })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setProfile((prev: any) => ({ ...prev, balance: Number(prev.balance) - Number(selectedLeague.entry_fee) }));
      setMatchNumber(1);
      setupMatch();
    } catch (error: any) { 
      setErrorMsg(error.message); 
      setGameState('lobby');
    }
  };

  const setupMatch = () => {
    const newDeck = createDeck();
    const newHands = [];
    for (let i = 0; i < 5; i++) {
      newHands.push(newDeck.splice(0, 7)); 
    }
    const firstDiscard = newDeck.pop()!;
    const newCutCard = newDeck.pop()!; 
    
    setDeck(newDeck);
    setHands(newHands);
    setDiscard([firstDiscard]);
    setCutCard(newCutCard);
    setPlayersOut([false, false, false, false, false]);
    setCurrentTurn(0);
    setDirection(1);
    setDrawPenalty(0);
    setTimeLeft(60);
    setGameState('playing');
  };

  const isValidMove = (card: CardType, topCard: CardType) => {
    if (card.rank === 'JOKER') return true;
    if (drawPenalty > 0) return card.rank === '2' || card.rank === '3' || card.rank === 'JOKER' || card.rank === 'A'; 
    if (card.suit === 'A' || card.rank === 'A') return true; 
    if (card.suit === topCard.suit) return true;
    if (card.rank === topCard.rank) return true;
    return false;
  };

  const handlePlayCard = (card: CardType, playerIndex: number) => {
    if (playerIndex !== currentTurn || playersOut[playerIndex]) return;

    const topCard = discard[discard.length - 1];

    if (!isValidMove(card, topCard)) {
      if (playerIndex === 0) setErrorMsg("Invalid move.");
      return;
    }

    setErrorMsg('');
    setTimeLeft(60); 
    
    if (['2', '3', '8', 'J', 'JOKER', 'A'].includes(card.rank)) playSound(specialAudioRef);
    else playSound(playAudioRef);

    const newHands = [...hands];
    newHands[playerIndex] = newHands[playerIndex].filter(c => c.id !== card.id);
    setHands(newHands);
    setDiscard(prev => [...prev, card]);

    let step = 1;
    let newDirection = direction;
    let newPenalty = drawPenalty;

    if (card.rank === '7' && cutCard && card.suit === cutCard.suit) {
        handleCutRule(); 
        return;
    }

    if (card.rank === 'A') newPenalty = 0;
    else if (card.rank === 'J') { newDirection = direction * -1; setDirection(newDirection); }
    else if (card.rank === '8') step = 2; 
    else if (card.rank === '2') newPenalty += 2;
    else if (card.rank === '3') newPenalty += 3;
    else if (card.rank === 'JOKER') newPenalty += 5;
    
    setDrawPenalty(newPenalty);

    if (card.rank === 'A') {
        if (playerIndex === 0) { setShowSuitPicker(true); return; } 
        else { /* Bot picks suit */ }
    }

    const newPlayersOut = [...playersOut];
    if (newHands[playerIndex].length === 0) {
        newPlayersOut[playerIndex] = true;
        setPlayersOut(newPlayersOut);
    }

    const activePlayersCount = newPlayersOut.filter(p => p === false).length;
    if (activePlayersCount <= 1) {
        const winnerIndex = newPlayersOut.findIndex(p => p === false);
        endMatch(winnerIndex);
        return;
    }

    let nextTurn = (playerIndex + (step * newDirection) + 5) % 5;
    while (newPlayersOut[nextTurn]) {
        nextTurn = (nextTurn + newDirection + 5) % 5;
    }
    setCurrentTurn(nextTurn);
  };

  const handleCutRule = () => {
    let lowestPoints = Infinity;
    let winnerIndex = 0;
    
    hands.forEach((hand, idx) => {
        if (playersOut[idx]) return;
        const pts = calculatePoints(hand);
        if (pts < lowestPoints) {
            lowestPoints = pts;
            winnerIndex = idx;
        }
    });
    endMatch(winnerIndex);
  };

  const drawCard = () => {
    if (currentTurn !== 0 || playersOut[0]) return;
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
    setTimeLeft(60);

    let nextTurn = (0 + direction + 5) % 5;
    while (playersOut[nextTurn]) {
        nextTurn = (nextTurn + direction + 5) % 5;
    }
    setCurrentTurn(nextTurn);
  };

  const endMatch = async (winnerIndex: number) => {
    if (winnerIndex === 0) {
      playSound(winAudioRef);
      
      // Credit match win
      const matchBonus = Math.floor(Math.random() * (selectedLeague.random_win_max - selectedLeague.random_win_min + 1)) + selectedLeague.random_win_min;
      const { data: { user } } = await supabase.auth.getUser();
      await fetch('/api/play/matatu', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id, action: 'match_win', prize: matchBonus })
      });
      setProfile((prev: any) => ({ ...prev, balance: Number(prev.balance) + matchBonus }));
      
      // Check if they won the whole league
      if (matchNumber >= selectedLeague.total_matches) {
        creditLeagueWinnings(selectedLeague.final_prize);
        setGameState('league_won');
      } else {
        setGameState('match_won');
      }
    } else {
      playSound(loseAudioRef);
      setGameState('eliminated');
    }
  };

  const creditLeagueWinnings = async (prize: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    await fetch('/api/play/matatu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leagueId: selectedLeague.id, userId: user?.id, action: 'league_win', prize })
    });
    setProfile((prev: any) => ({ ...prev, balance: Number(prev.balance) + prize }));
  };

  const handleNextMatch = () => {
    setMatchNumber(prev => prev + 1);
    setupMatch();
  };

  // --- BOT AI ---
  useEffect(() => {
    if (gameState === 'playing' && currentTurn > 0 && !playersOut[currentTurn]) {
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
          
          let nextTurn = (currentTurn + (1 * direction) + 5) % 5;
          while (playersOut[nextTurn]) {
              nextTurn = (nextTurn + direction + 5) % 5;
          }
          setCurrentTurn(nextTurn);
        }
      }, 1500); 
      return () => clearTimeout(timer);
    }
  }, [currentTurn, gameState, hands, deck, discard, drawPenalty, direction, playersOut]);

  const selectSuit = (suit: string) => {
    setShowSuitPicker(false);
    let nextTurn = (0 + direction + 5) % 5;
    while (playersOut[nextTurn]) {
        nextTurn = (nextTurn + direction + 5) % 5;
    }
    setCurrentTurn(nextTurn); 
  };

  if (isPortrait) return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#050505', color: 'white' }}>Please rotate your phone.</div>;
  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', height: '100vh' }}>Loading...</div>;

  const tableGreen = 'radial-gradient(circle at center, #1e5c48 0%, #0a2e24 100%)'; 

  return (
    <div style={{ backgroundColor: gameState === 'playing' ? tableGreen : '#0d0b14', minHeight: '100vh', color: 'white', padding: '10px', display: 'flex', flexDirection: 'column', transition: 'background 0.5s ease', fontFamily: 'sans-serif' }}>
      
      {/* 1. LOBBY */}
      {gameState === 'lobby' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0 }}>Matatu Leagues</h1>
            <div style={{ background: '#1e1b2e', padding: '8px 16px', borderRadius: '12px', border: '1px solid #a855f7' }}>
              <span style={{ color: '#fbbf24', fontWeight: 'bold' }}>{Number(profile?.balance || 0).toLocaleString()} UGX</span>
            </div>
          </div>
          {errorMsg && <div style={{ color: '#ef4444', textAlign: 'center', marginBottom: '10px', background: 'rgba(0,0,0,0.5)', padding: '10px', borderRadius: '8px' }}>{errorMsg}</div>}
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
            {leagues.map((league) => (
              <div key={league.id} onClick={() => handleLeagueClick(league)} style={{ position: 'relative', borderRadius: '16px', overflow: 'hidden', cursor: 'pointer', height: '160px', border: '1px solid #a855f7' }}>
                <img src={LEAGUE_IMAGES[league.league_number as keyof typeof LEAGUE_IMAGES]} alt="League" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.6 }} />
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)' }}></div>
                <div style={{ position: 'absolute', bottom: '10px', left: '10px', right: '10px' }}>
                  <h3 style={{ color: '#fff', margin: '0 0 5px 0', fontSize: '1.1rem' }}>League {league.league_number}</h3>
                  <p style={{ margin: '0 0 2px 0', fontSize: '0.75rem', color: '#fbbf24' }}>Entry: {league.entry_fee.toLocaleString()} UGX</p>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#10b981', fontWeight: 'bold' }}>Prize: {league.final_prize.toLocaleString()} UGX</p>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 2. LEAGUE VIEW */}
      {gameState === 'league_view' && selectedLeague && (
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <h1 style={{ fontFamily: 'Playfair Display, serif', color: '#a855f7' }}>League {selectedLeague.league_number}</h1>
          <p style={{ color: '#9ca3af' }}>Total Matches: {selectedLeague.total_matches}</p>
          <p style={{ color: '#fbbf24', fontSize: '1.2rem', fontWeight: 'bold' }}>Grand Prize: {selectedLeague.final_prize.toLocaleString()} UGX</p>
          
          <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '16px', marginTop: '20px', border: '1px solid #333' }}>
            <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: '20px' }}>Win all {selectedLeague.total_matches} matches to claim the grand prize. Lose one match and you are eliminated. You earn cash for every match you win!</p>
            <button onClick={startMatchmaking} style={{ width: '100%', padding: '15px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '1.1rem' }}>Find Opponents</button>
            <button onClick={() => setGameState('lobby')} style={{ marginTop: '10px', background: 'transparent', color: '#9ca3af', border: 'none' }}>Back to Leagues</button>
          </div>
        </div>
      )}

      {/* 3. AVATAR SELECTION */}
      {gameState === 'avatar_select' && (
        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <h2 style={{ color: '#fff', marginBottom: '20px' }}>Choose Your Avatar</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '15px' }}>
            {AVATAR_SEEDS.map(seed => (
              <div key={seed} onClick={() => confirmAvatar(seed)} style={{ background: '#1e1b2e', borderRadius: '50%', padding: '5px', cursor: 'pointer', border: '2px solid #333', transition: '0.2s' }}>
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`} alt="avatar" style={{ width: '100%', borderRadius: '50%' }} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. MATCHMAKING */}
      {gameState === 'matchmaking' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1 }}>
          <div style={{ width: '80px', height: '80px', border: '4px solid #a855f7', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite', marginBottom: '20px' }}></div>
          <h2 style={{ color: '#a855f7', fontWeight: 'bold' }}>Searching for Real Players...</h2>
          <p style={{ color: '#9ca3af' }}>Looking for active users in League {selectedLeague.league_number}</p>
          <style>{`@keyframes spin { 100% { transform: rotate(360deg); } }`}</style>
        </div>
      )}

      {/* 5. GAME ARENA */}
      {gameState === 'playing' && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>
          
          <div style={{ position: 'absolute', top: '10px', left: '10px', zIndex: 10 }}>
            <div style={{ background: 'rgba(0,0,0,0.6)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold' }}>
              Match {matchNumber} of {selectedLeague.total_matches}
            </div>
            {timeLeft < 20 && currentTurn === 0 && !playersOut[0] && (
               <div style={{ background: 'rgba(239, 68, 68, 0.9)', padding: '5px 10px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 'bold', marginTop: '5px' }}>⏳ {timeLeft}s Left!</div>
            )}
          </div>

          {/* Opponents */}
          <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: '20px', marginTop: '40px' }}>
            {[1, 2, 3, 4].map(idx => (
              <div key={idx} style={{ textAlign: 'center', opacity: (currentTurn === idx && !playersOut[idx]) ? 1 : 0.5, transform: (currentTurn === idx && !playersOut[idx]) ? 'scale(1.1)' : 'scale(1)', transition: '0.3s' }}>
                <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${botNames[idx-1] || 'random'}`} alt="avatar" style={{ width: '40px', height: '40px', borderRadius: '50%', border: currentTurn === idx ? '2px solid #fbbf24' : '2px solid #333', backgroundColor: '#1e1b2e' }} />
                <div style={{ fontSize: '0.7rem', color: '#fff', fontWeight: 'bold', marginTop: '3px' }}>{botNames[idx-1]}</div>
                {playersOut[idx] ? (
                    <div style={{ fontSize: '0.6rem', color: '#ef4444', fontWeight: 'bold' }}>OUT</div>
                ) : (
                    <div style={{ display: 'flex', justifyContent: 'center', marginTop: '-10px', zIndex: -1 }}>
                    {[...Array(Math.min(hands[idx]?.length || 0, 5))].map((_, i) => (
                        <div key={i} style={{ width: '15px', height: '25px', backgroundColor: '#b91c1c', border: '1px solid #fff', borderRadius: '3px', marginLeft: i > 0 ? '-10px' : '0', transform: `rotate(${(i - 2) * 10}deg)` }}></div>
                    ))}
                    </div>
                )}
              </div>
            ))}
          </div>

          {/* Center Area */}
          <div style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '30px' }}>
            
            {/* Draw Pile + Cut Card */}
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <div onClick={drawCard} style={{ position: 'relative', width: '70px', height: '105px', cursor: 'pointer', zIndex: 2 }}>
                <div style={{ position: 'absolute', top: '2px', left: '2px', width: '100%', height: '100%', backgroundColor: '#991b1b', borderRadius: '8px', border: '1px solid #fff' }}></div>
                <div style={{ position: 'absolute', top: '4px', left: '4px', width: '100%', height: '100%', backgroundColor: '#7f1d1d', borderRadius: '8px', border: '1px solid #fff' }}></div>
                <div style={{ position: 'absolute', top: '6px', left: '6px', width: '100%', height: '100%', backgroundColor: '#b91c1c', borderRadius: '8px', border: '1px solid #fff', display: 'flex', justifyContent: 'center', alignItems: 'center', boxShadow: '2px 2px 5px rgba(0,0,0,0.5)' }}>
                  <span style={{ fontSize: '0.7rem', color: 'white', fontWeight: 'bold' }}>DRAW</span>
                </div>
              </div>
              {cutCard && (
                 <div style={{ marginLeft: '10px', zIndex: 1 }}>
                    <PlayingCard card={cutCard} index={0} />
                 </div>
              )}
            </div>

            {/* Scattered Discard Pile */}
            <div style={{ position: 'relative', width: '100px', height: '120px' }}>
              {discard.slice(-6).map((card, i) => {
                const rotation = (Math.random() - 0.5) * 40; 
                const offsetX = (Math.random() - 0.5) * 30;
                const offsetY = (Math.random() - 0.5) * 30;
                return (
                  <div key={card.id} style={{ position: 'absolute', top: offsetY, left: offsetX, transform: `rotate(${rotation}deg)`, zIndex: i }}>
                    <PlayingCard card={card} index={0} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* User Hand */}
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', height: '130px', paddingBottom: '20px', opacity: (currentTurn === 0 && !playersOut[0]) ? 1 : 0.5 }}>
            {playersOut[0] ? (
                <h2 style={{ color: '#ef4444', fontWeight: 'bold' }}>YOU ARE OUT - Waiting for others...</h2>
            ) : (
                hands[0]?.map((card, idx) => (
                <PlayingCard 
                    key={card.id} 
                    card={card} 
                    index={idx}
                    isPlayable={isValidMove(card, discard[discard.length - 1]) && currentTurn === 0}
                    onClick={() => handlePlayCard(card, 0)}
                />
                ))
            )}
          </div>
        </div>
      )}

      {/* GAME OVER SCREENS */}
      {gameState === 'match_won' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.95)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 50 }}>
          <h1 style={{ color: '#10b981', fontSize: '3rem', fontWeight: '900' }}>MATCH WON</h1>
          <p style={{color: '#fbbf24'}}>You earned a match bonus!</p>
          <button onClick={handleNextMatch} style={{ padding: '12px 40px', background: '#0ea5e9', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', marginTop: '20px' }}>NEXT MATCH</button>
        </div>
      )}

      {gameState === 'eliminated' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.95)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 50 }}>
          <h1 style={{ color: '#ef4444', fontSize: '3rem', fontWeight: '900' }}>ELIMINATED</h1>
          <p style={{ color: '#9ca3af', marginBottom: '30px' }}>You lost the match. Better luck next time.</p>
          <button onClick={() => setGameState('lobby')} style={{ padding: '12px 40px', background: '#0ea5e9', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>PLAY AGAIN</button>
        </div>
      )}

      {gameState === 'league_won' && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.95)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 50 }}>
          <h1 style={{ color: '#fbbf24', fontSize: '3rem', fontWeight: '900' }}>CHAMPION!</h1>
          <p style={{ color: '#10b981', fontSize: '1.5rem', fontWeight: 'bold' }}>+{selectedLeague.final_prize.toLocaleString()} UGX</p>
          <button onClick={() => setGameState('lobby')} style={{ padding: '12px 40px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', marginTop: '20px' }}>COLLECT & RETURN</button>
        </div>
      )}

      {showSuitPicker && (
         <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.8)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 50 }}>
            <div style={{ background: '#0d0b14', padding: '20px', borderRadius: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', border: '1px solid #333' }}>
              <h3 style={{ marginTop: 0, marginBottom: '15px', color: 'white' }}>Choose Next Suit</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                {SUITS.map(suit => (
                   <div key={suit} onClick={() => selectSuit(suit)} style={{ width: '60px', height: '60px', background: '#1e1b2e', borderRadius: '8px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '2rem', color: suit === '♥' || suit === '♦' ? '#ef4444' : '#fff', cursor: 'pointer', border: '1px solid #333' }}>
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