'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function DepositPage() {
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [message, setMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  
  const supabase = createClient();
  const router = useRouter();
  const pollingRef = useRef<NodeJS.Timeout | null>(null);

  // Clear polling if user leaves page
  useEffect(() => {
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  const checkPaymentStatus = async (transactionId: string) => {
    try {
      const res = await fetch('/api/deposit/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transactionId }),
      });
      
      const data = await res.json();
      
      // If the API confirms PesaJet says it's completed
      if (data.success) {
        if (pollingRef.current) clearInterval(pollingRef.current);
        setVerifying(false);
        setIsSuccess(true);
        setMessage('Deposit successful! Your balance has been updated.');
      }
    } catch (err) {
      console.error("Error checking status:", err);
    }
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setIsSuccess(false);

    const depositAmount = Number(amount);
    if (!depositAmount || depositAmount < 500) {
      setMessage('Minimum deposit is 500 UGX.');
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in first.");

      // Call our deposit API to trigger PesaJet prompt
      const res = await fetch('/api/deposit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: depositAmount, phone: phone, userId: user.id }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to initiate payment");

      const txId = data.transactionId;

      setMessage('USSD Prompt sent! Please enter your PIN on your phone.');
      setVerifying(true);
      setLoading(false);

      // Start polling PesaJet every 3 seconds
      checkPaymentStatus(txId);
      pollingRef.current = setInterval(() => checkPaymentStatus(txId), 3000);

    } catch (error: any) {
      setMessage(`Error: ${error.message}`);
      setLoading(false);
    }
  };

  // Calculate the fee to show the user before they pay
  const parsedAmount = Number(amount) || 0;
  const fee = parsedAmount * 0.035;
  const totalToPay = parsedAmount + fee;

  if (isSuccess) {
    return (
      <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '20px', color: 'white' }}>
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(16, 185, 129, 0.1)', border: '2px solid #10b981', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '20px' }}>
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', marginBottom: '10px', color: '#10b981' }}>Deposit Successful</h2>
        <p style={{ color: '#9ca3af', marginBottom: '30px', textAlign: 'center' }}>{message}</p>
        <button 
          onClick={() => router.push('/dashboard')}
          style={{ background: '#a855f7', color: 'white', padding: '15px 40px', borderRadius: '30px', fontWeight: 'bold', border: 'none', cursor: 'pointer' }}
        >
          Return Home
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px 15px', backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '30px' }}>
        <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', color: '#a855f7', fontSize: '1.5rem', cursor: 'pointer', marginRight: '15px' }}>
          ←
        </button>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0 }}>Deposit Funds</h1>
      </div>

      {/* Form Container */}
      <div style={{ background: '#1e1b2e', border: '1px solid #333', borderRadius: '15px', padding: '20px' }}>
        <form onSubmit={handleDeposit}>
          
          <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Amount (UGX)</label>
          <input 
            type="number" 
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Min 500"
            min="500"
            required
            disabled={verifying}
            style={{ width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #333', background: '#0d0b14', color: '#fff', fontSize: '1rem', marginBottom: '5px' }}
          />
          <p style={{ fontSize: '0.75rem', color: '#9ca3af', margin: '0 0 20px 0' }}>Minimum deposit: 500 UGX</p>

          <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '8px' }}>Phone Number (MTN or Airtel)</label>
          <input 
            type="tel" 
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 0771234567"
            required
            disabled={verifying}
            style={{ width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #333', background: '#0d0b14', color: '#fff', fontSize: '1rem', marginBottom: '20px' }}
          />

          {/* Fee Breakdown */}
          {parsedAmount > 0 && (
            <div style={{ backgroundColor: '#0d0b14', borderRadius: '8px', padding: '15px', marginBottom: '20px', border: '1px dashed #a855f7' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#9ca3af', marginBottom: '8px' }}>
                <span>Amount to Credit:</span>
                <span>{parsedAmount.toLocaleString()} UGX</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#fbbf24', marginBottom: '8px' }}>
                <span>Collection Fee (3.5%):</span>
                <span>+{fee.toLocaleString()} UGX</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', color: '#a855f7', fontWeight: 'bold', borderTop: '1px solid #333', paddingTop: '8px' }}>
                <span>Total to Pay:</span>
                <span>{totalToPay.toLocaleString()} UGX</span>
              </div>
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading || verifying}
            style={{ 
              width: '100%', padding: '15px', borderRadius: '8px', border: 'none', 
              background: '#a855f7', color: 'white', fontWeight: 'bold', fontSize: '1rem', 
              cursor: (loading || verifying) ? 'not-allowed' : 'pointer', opacity: (loading || verifying) ? 0.6 : 1
            }}
          >
            {loading ? 'Sending Prompt...' : verifying ? 'Waiting for PIN...' : 'Deposit Now'}
          </button>
        </form>

        {/* Status Message */}
        {message && (
          <div style={{ marginTop: '20px', padding: '15px', borderRadius: '8px', background: message.includes('Error') || message.includes('Minimum') ? 'rgba(239, 68, 68, 0.1)' : 'rgba(168, 85, 247, 0.1)', border: `1px solid ${message.includes('Error') || message.includes('Minimum') ? '#ef4444' : '#a855f7'}`, color: message.includes('Error') || message.includes('Minimum') ? '#ef4444' : '#a855f7', fontSize: '0.9rem', textAlign: 'center' }}>
            {verifying && (
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '10px' }}>
                <svg className="spinner" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="12" y1="2" x2="12" y2="6"></line><line x1="12" y1="18" x2="12" y2="22"></line><line x1="4.93" y1="4.93" x2="7.76" y2="7.76"></line><line x1="16.24" y1="16.24" x2="19.07" y2="19.07"></line><line x1="2" y1="12" x2="6" y2="12"></line><line x1="18" y1="12" x2="22" y2="12"></line><line x1="4.93" y1="19.07" x2="7.76" y2="16.24"></line><line x1="16.24" y1="7.76" x2="19.07" y2="4.93"></line>
                </svg>
              </div>
            )}
            {message}
          </div>
        )}
      </div>
      
      <style>{`
        .spinner { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}