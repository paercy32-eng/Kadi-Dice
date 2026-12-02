'use client';

import Link from 'next/link';

export default function LandingPage() {
  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', overflowX: 'hidden' }}>
      
      {/* Top Navigation */}
      <nav style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 20px', borderBottom: '1px solid rgba(168, 85, 247, 0.2)' }}>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', fontWeight: 'bold', color: '#a855f7', margin: 0 }}>
          Kadi <span style={{ color: '#fbbf24' }}>&</span> Dice
        </h1>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Link href="/login" style={{ textDecoration: 'none', color: 'white', padding: '8px 16px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>
            Login
          </Link>
          <Link href="/register" className="btn-primary" style={{ textDecoration: 'none', padding: '8px 16px', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 'bold' }}>
            Sign Up
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <div style={{ padding: '60px 20px', textAlign: 'center', position: 'relative' }}>
        {/* Background Glow */}
        <div style={{ position: 'absolute', top: '0', left: '50%', transform: 'translateX(-50%)', width: '300px', height: '300px', background: '#a855f7', filter: 'blur(100px)', opacity: 0.3, zIndex: 0 }}></div>
        
        <div style={{ position: 'relative', zIndex: 1 }}>
          <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '3rem', fontWeight: '900', marginBottom: '15px', lineHeight: '1.2' }}>
            Play. Win. <br />
            <span className="gold-text">Earn Real Cash.</span>
          </h1>
          <p style={{ color: '#9ca3af', fontSize: '1rem', maxWidth: '400px', margin: '0 auto 30px auto', lineHeight: '1.6' }}>
            The ultimate destination for Matatu and Ludo. Join leagues, compete with players, and withdraw your winnings instantly.
          </p>
          
          <Link href="/register" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-block', padding: '16px 40px', borderRadius: '30px', fontSize: '1.1rem', fontWeight: 'bold' }}>
            Start Playing Now
          </Link>
        </div>
      </div>

      {/* Games Section */}
      <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto' }}>
        <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', textAlign: 'center', marginBottom: '30px' }}>
          Choose Your Game
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Matatu Card */}
          <Link href="/register" style={{ textDecoration: 'none' }}>
            <div className="game-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '16px', background: 'linear-gradient(135deg, #a855f7, #4c1d95)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
              </div>
              <div>
                <h3 style={{ color: 'white', fontSize: '1.4rem', margin: '0 0 5px 0', fontWeight: 'bold' }}>Matatu</h3>
                <p style={{ color: '#9ca3af', fontSize: '0.85rem', margin: 0 }}>The classic African card game. 6 Leagues available.</p>
              </div>
            </div>
          </Link>

          {/* Ludo Card */}
          <Link href="/register" style={{ textDecoration: 'none' }}>
            <div className="game-card" style={{ padding: '20px', display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '80px', height: '80px', borderRadius: '16px', background: 'linear-gradient(135deg, #fbbf24, #b45309)', display: 'flex', justifyContent: 'center', alignItems: 'center', flexShrink: 0 }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><circle cx="15.5" cy="15.5" r="1.5"></circle><circle cx="15.5" cy="8.5" r="1.5"></circle><circle cx="8.5" cy="15.5" r="1.5"></circle><circle cx="12" cy="12" r="1.5"></circle></svg>
              </div>
              <div>
                <h3 style={{ color: 'white', fontSize: '1.4rem', margin: '0 0 5px 0', fontWeight: 'bold' }}>Ludo Dice</h3>
                <p style={{ color: '#9ca3af', fontSize: '0.85rem', margin: 0 }}>Roll the dice and race to victory. 6 Leagues available.</p>
              </div>
            </div>
          </Link>

        </div>
      </div>

      {/* Features Section */}
      <div style={{ padding: '40px 20px', marginTop: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', maxWidth: '600px', margin: '0 auto' }}>
          
          <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '16px', textAlign: 'center', border: '1px solid rgba(168, 85, 247, 0.1)' }}>
            <h4 style={{ color: '#fbbf24', fontSize: '1.2rem', margin: '0 0 5px 0' }}>Instant Payouts</h4>
            <p style={{ color: '#9ca3af', fontSize: '0.8rem', margin: 0 }}>Withdraw to Mobile Money</p>
          </div>

          <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '16px', textAlign: 'center', border: '1px solid rgba(168, 85, 247, 0.1)' }}>
            <h4 style={{ color: '#fbbf24', fontSize: '1.2rem', margin: '0 0 5px 0' }}>Fair Play</h4>
            <p style={{ color: '#9ca3af', fontSize: '0.8rem', margin: 0 }}>Randomized match outcomes</p>
          </div>

        </div>
      </div>

      {/* Footer */}
      <footer style={{ textAlign: 'center', padding: '30px 20px', color: '#6b7280', fontSize: '0.8rem', borderTop: '1px solid rgba(168, 85, 247, 0.2)', marginTop: '40px' }}>
        &copy; {new Date().getFullYear()} Kadi & Dice. All rights reserved.
      </footer>
    </div>
  );
              }
