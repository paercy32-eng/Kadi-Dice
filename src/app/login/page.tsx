'use client';

import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Login() {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (!name || !password) throw new Error("Please fill in all fields.");

      // Convert the username back to the fake email format used during registration
      const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      const email = `${cleanName}@kadidice.com`;

      // Authenticate with Supabase
      const { error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password,
      });

      if (error) throw new Error("Invalid username or password.");

      // Redirect to the Game Dashboard
      router.push('/dashboard');
      router.refresh();
      
    } catch (error: any) {
      setErrorMsg(error.message || 'Login failed.');
      setLoading(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', display: 'flex', flexDirection: 'column', padding: '20px', color: 'white' }}>
      
      {/* Background Glow */}
      <div style={{ position: 'absolute', top: '15%', left: '50%', transform: 'translateX(-50%)', width: '250px', height: '250px', background: '#a855f7', filter: 'blur(100px)', opacity: 0.2, zIndex: 0 }}></div>

      {/* Header */}
      <div style={{ textAlign: 'center', marginTop: '60px', marginBottom: '40px', position: 'relative', zIndex: 1 }}>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2.5rem', fontWeight: 'bold', color: '#a855f7', margin: '0 0 5px 0' }}>
          Kadi <span style={{ color: '#fbbf24' }}>&</span> Dice
        </h1>
        <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Welcome back, Champion</p>
      </div>

      {/* Form Container */}
      <div style={{ background: '#1e1b2e', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '20px', padding: '25px 20px', position: 'relative', zIndex: 1, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Username Input */}
          <div style={{ position: 'relative' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Username</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: '#a855f7' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </div>
              <input 
                type="text" 
                placeholder="Enter your username" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{ width: '100%', padding: '16px 16px 16px 45px', backgroundColor: '#0d0b14', border: '1px solid #333', borderRadius: '12px', color: 'white', fontSize: '1rem', outline: 'none' }}
              />
            </div>
          </div>

          {/* Password Input */}
          <div style={{ position: 'relative' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Password</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: '#a855f7' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
              </div>
              <input 
                type="password" 
                placeholder="Enter your password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{ width: '100%', padding: '16px 16px 16px 45px', backgroundColor: '#0d0b14', border: '1px solid #333', borderRadius: '12px', color: 'white', fontSize: '1rem', outline: 'none' }}
              />
            </div>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div style={{ color: '#ef4444', fontSize: '0.85rem', textAlign: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '8px' }}>
              {errorMsg}
            </div>
          )}

          {/* Login Button */}
          <button 
            type="submit" 
            disabled={loading}
            className="btn-primary"
            style={{ 
              padding: '16px', 
              borderRadius: '12px', 
              fontSize: '1.1rem', 
              fontWeight: 'bold',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              marginTop: '10px'
            }}
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        {/* Footer Link */}
        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem', color: '#9ca3af' }}>
          Don't have an account? <Link href="/register" style={{ color: '#fbbf24', textDecoration: 'none', fontWeight: 'bold' }}>Sign Up</Link>
        </div>
      </div>
    </div>
  );
}
