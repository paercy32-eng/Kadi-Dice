'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function AdminWithdrawals() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClient();
  const router = useRouter();

  const fetchRequests = async () => {
    // Fetch pending requests and join user data
    const { data } = await supabase
      .from('withdrawal_requests')
      .select('*, profiles(full_name, balance)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });
    
    if (data) setRequests(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleApprove = async (req: any) => {
    if (!confirm(`Approve withdrawal of ${req.amount} UGX for ${req.profiles?.full_name}?`)) return;

    try {
      // 1. Mark request as approved
      await supabase.from('withdrawal_requests').update({ status: 'approved' }).eq('id', req.id);
      
      // 2. Log Completed Transaction
      await supabase.from('transactions').insert({
        user_id: req.user_id,
        type: 'withdraw',
        amount: req.amount,
        status: 'completed'
      });

      alert('Withdrawal Approved!');
      fetchRequests();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleReject = async (req: any) => {
    if (!confirm(`Reject request? The ${req.amount} UGX will be refunded to the user.`)) return;

    try {
      // 1. Mark as rejected
      await supabase.from('withdrawal_requests').update({ status: 'rejected' }).eq('id', req.id);
      
      // 2. Refund User Balance
      const currentBal = Number(req.profiles?.balance || 0);
      await supabase.from('profiles').update({ balance: currentBal + Number(req.amount) }).eq('id', req.user_id);

      alert('Withdrawal Rejected and Refunded.');
      fetchRequests();
    } catch (err: any) {
      alert(err.message);
    }
  };

  if (loading) return <div style={{ color: 'white', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', minHeight: '100vh' }}>Loading...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/admin')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Pending Withdrawals</h1>
      </div>

      {requests.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: '50px' }}>No pending requests.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {requests.map(req => (
            <div key={req.id} style={{ background: '#1e1b2e', border: '1px solid #333', borderRadius: '12px', padding: '15px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0' }}>{req.profiles?.full_name}</h3>
                  <p style={{ margin: 0, color: '#a855f7', fontSize: '0.9rem', fontWeight: 'bold' }}>{req.phone}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: '0 0 5px 0', color: '#9ca3af', fontSize: '0.8rem' }}>Amount</p>
                  <p style={{ margin: 0, color: '#10b981', fontWeight: 'bold', fontSize: '1.2rem' }}>{Number(req.amount).toLocaleString()} UGX</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button onClick={() => handleApprove(req)} style={{ padding: '10px', background: '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}>Approve</button>
                <button onClick={() => handleReject(req)} style={{ padding: '10px', background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '8px', fontWeight: 'bold' }}>Reject</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}