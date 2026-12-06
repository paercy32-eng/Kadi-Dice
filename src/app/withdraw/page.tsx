'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function WithdrawPage() {
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const { data } = await supabase.from('profiles').select('balance').eq('id', user.id).single();
      if (data) setBalance(Number(data.balance));
      setLoading(false);
    };
    fetchProfile();
  }, [router, supabase]);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const numAmount = Number(amount);
    if (numAmount < 2000) return setErrorMsg("Minimum withdrawal is 2,000 UGX.");
    if (numAmount > balance) return setErrorMsg("Insufficient balance.");

    setSubmitting(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not logged in");

      // 1. Calculate Net Amount (5% fee)
      const netAmount = numAmount * 0.95;

      // 2. Deduct from balance immediately
      const newBalance = balance - numAmount;
      const { error: balError } = await supabase.from('profiles').update({ balance: newBalance }).eq('id', user.id);
      if (balError) throw balError;

      // 3. Insert request into withdrawals table
      const { error: reqError } = await supabase.from('withdrawals').insert({
        user_id: user.id,
        amount: numAmount,
        net_amount: netAmount,
        phone: phone,
        account_name: name,
        status: 'pending'
      });

      if (reqError) throw reqError;

      setSuccessMsg(`Withdrawal request for ${numAmount.toLocaleString()} UGX submitted! You will receive ${netAmount.toLocaleString()} UGX after the 5% fee.`);
      setBalance(newBalance);
      setAmount('');
      setPhone('');
      setName('');

    } catch (error: any) {
      setErrorMsg(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', minHeight: '100vh', backgroundColor: '#0d0b14' }}>Loading...</div>;

  const numAmount = Number(amount) || 0;
  const netAmount = numAmount * 0.95;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0 }}>Withdraw Funds</h1>
      </div>

      <div style={{ background: '#1e1b2e', border: '1px solid #333', borderRadius: '16px', padding: '20px' }}>
        <p style={{ margin: '0 0 20px 0', fontSize: '0.9rem', color: '#9ca3af', textAlign: 'center' }}>
          Available Balance: <strong style={{ color: '#fbbf24' }}>{balance.toLocaleString()} UGX</strong>
        </p>

        <form onSubmit={handleWithdraw} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '5px' }}>Amount (Min 2,000)</label>
            <input 
              type="number" value={amount} onChange={(e) => setAmount(e.target.value)} required
              style={{ width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #333', background: '#0d0b14', color: 'white', outline: 'none' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '5px' }}>Phone Number (MTN/Airtel)</label>
            <input 
              type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="e.g. 0771234567"
              style={{ width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #333', background: '#0d0b14', color: 'white', outline: 'none' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#9ca3af', marginBottom: '5px' }}>Account Name</label>
            <input 
              type="text" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Registered Name"
              style={{ width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #333', background: '#0d0b14', color: 'white', outline: 'none' }}
            />
          </div>

          {/* Fee Breakdown */}
          {numAmount >= 2000 && (
            <div style={{ backgroundColor: 'rgba(168, 85, 247, 0.1)', border: '1px solid #a855f7', borderRadius: '8px', padding: '15px', marginTop: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '5px' }}>
                <span style={{ color: '#9ca3af' }}>Amount:</span>
                <span>{numAmount.toLocaleString()} UGX</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '5px', color: '#ef4444' }}>
                <span>Fee (5%):</span>
                <span>-{(numAmount * 0.05).toLocaleString()} UGX</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', fontWeight: 'bold', color: '#fbbf24', borderTop: '1px solid #333', paddingTop: '5px', marginTop: '5px' }}>
                <span>You Receive:</span>
                <span>{netAmount.toLocaleString()} UGX</span>
              </div>
            </div>
          )}

          {errorMsg && <div style={{ color: '#ef4444', fontSize: '0.9rem', textAlign: 'center' }}>{errorMsg}</div>}
          {successMsg && <div style={{ color: '#10b981', fontSize: '0.9rem', textAlign: 'center' }}>{successMsg}</div>}

          <button 
            type="submit" disabled={submitting}
            style={{ width: '100%', padding: '16px', borderRadius: '8px', border: 'none', background: '#a855f7', color: 'white', fontWeight: 'bold', fontSize: '1rem', marginTop: '10px', cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}
          >
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>
      </div>
    </div>
  );
}