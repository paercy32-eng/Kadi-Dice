'use client';

import { useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Register() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const supabase = createClient();
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (name.trim().length < 3) throw new Error("Name must be at least 3 characters.");
      if (phone.trim().length < 9) throw new Error("Please enter a valid phone number.");
      if (password.length < 6) throw new Error("Password must be at least 6 characters.");

      // 1. Call our secure backend API to create the user
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, password }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed.");

      // 2. Automatically log them in
      const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: `${cleanName}@kadidice.com`,
        password: password,
      });

      if (signInError) throw signInError;

      // 3. Redirect to the Game Dashboard
      router.push('/dashboard');
      router.refresh();
      
    } catch (error: any) {
      setErrorMsg(error.message || 'Registration failed.');
      setLoading(false);
    }
  };

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', display: 'flex', flexDirection: 'column', padding: '20px', color: 'white' }}>
      
      {/* Background Glow */}
      <div style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: '250px', height: '250px', background: '#a855f7', filter: 'blur(100px)', opacity: 0.2, zIndex: 0 }}></div>

      {/* Header */}
      <div style={{ textAlign: 'center', marginTop: '40px', marginBottom: '30px', position: 'relative', zIndex: 1 }}>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '2.5rem', fontWeight: 'bold', color: '#a855f7', margin: '0 0 5px 0' }}>
          Kadi <span style={{ color: '#fbbf24' }}>&</span> Dice
        </h1>
        <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Create an account to start playing</p>
      </div>

      {/* Form Container */}
      <div style={{ background: '#1e1b2e', border: '1px solid rgba(168, 85, 247, 0.3)', borderRadius: '20px', padding: '25px 20px', position: 'relative', zIndex: 1, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Name Input */}
          <div style={{ position: 'relative' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Username</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: '#a855f7' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              </div>
              <input 
                type="text" 
                placeholder="e.g. JohnDoe" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                style={{ width: '100%', padding: '16px 16px 16px 45px', backgroundColor: '#0d0b14', border: '1px solid #333', borderRadius: '12px', color: 'white', fontSize: '1rem', outline: 'none' }}
              />
            </div>
          </div>

          {/* Phone Input */}
          <div style={{ position: 'relative' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Phone Number</label>
            <div style={{ position: 'relative' }}>
              <div style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: '#a855f7' }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
              </div>
              <input 
                type="tel" 
                placeholder="e.g. 0771234567" 
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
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
                placeholder="Create a password" 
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

          {/* Register Button */}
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
            {loading ? 'Creating Account...' : 'Sign Up & Play'}
          </button>
        </form>

        {/* Footer Link */}
        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem', color: '#9ca3af' }}>
          Already have an account? <Link href="/login" style={{ color: '#fbbf24', textDecoration: 'none', fontWeight: 'bold' }}>Log In</Link>
        </div>
      </div>
    </div>
  );
}
