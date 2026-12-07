'use client';

import { useRouter } from 'next/navigation';

export default function LudoArena() {
  const router = useRouter();

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', color: 'white', padding: '20px', textAlign: 'center' }}>
      
      <div style={{ width: '120px', height: '120px', borderRadius: '50%', background: 'linear-gradient(135deg, #fbbf24, #b45309)', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '30px', boxShadow: '0 0 50px rgba(251, 191, 36, 0.4)' }}>
        <svg width="60" height="60" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><circle cx="15.5" cy="15.5" r="1.5"></circle><circle cx="15.5" cy="8.5" r="1.5"></circle><circle cx="8.5" cy="15.5" r="1.5"></circle></svg>
      </div>

      <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '3rem', color: '#fbbf24', margin: '0 0 10px 0' }}>Ludo Dice</h1>
      <h2 style={{ fontSize: '1.5rem', color: '#fff', margin: '0 0 20px 0', letterSpacing: '2px' }}>COMING SOON</h2>
      
      <p style={{ color: '#9ca3af', maxWidth: '400px', lineHeight: '1.6', marginBottom: '40px' }}>
        We are currently perfecting the real-time multiplayer Ludo experience. Get ready to roll the dice and compete against real players for massive prizes!
      </p>

      <button onClick={() => router.push('/dashboard')} style={{ padding: '15px 40px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '30px', fontWeight: 'bold', fontSize: '1rem', cursor: 'pointer' }}>
        Back to Dashboard
      </button>
    </div>
  );
}