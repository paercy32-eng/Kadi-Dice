'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function AdminWithdrawals() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);

  const supabase = createClient();
  const router = useRouter();

  const fetchRequests = async () => {
    const { data } = await supabase
      .from('withdrawals')
      .select('*, profiles(full_name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });
    
    if (data) setRequests(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleAction = async (withdrawalId: string, action: 'approve' | 'reject') => {
    const msg = action === 'approve' ? "Approve this payout and send via PesaJet?" : "Reject this request and refund the user?";
    if (!confirm(msg)) return;

    setProcessing(withdrawalId);
    try {
      const res = await fetch('/api/withdraw/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ withdrawalId, action })
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      alert(action === 'approve' ? 'Payout sent successfully!' : 'Request rejected and user refunded.');
      fetchRequests();
    } catch (error: any) {
      alert("Error: " + error.message);
    } finally {
      setProcessing(null);
    }
  };

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', minHeight: '100vh', backgroundColor: '#0d0b14' }}>Loading...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/admin')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0 }}>Pending Withdrawals</h1>
      </div>

      {requests.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#9ca3af', marginTop: '50px' }}>No pending withdrawal requests.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          {requests.map(req => (
            <div key={req.id} style={{ background: '#1e1b2e', border: '1px solid #333', borderRadius: '12px', padding: '15px' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0', color: '#fff' }}>{req.account_name}</h3>
                  <p style={{ margin: 0, color: '#fbbf24', fontSize: '0.85rem', fontWeight: 'bold' }}>{req.phone}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: '0 0 5px 0', color: '#9ca3af', fontSize: '0.8rem' }}>Requested: {Number(req.amount).toLocaleString()} UGX</p>
                  <p style={{ margin: 0, color: '#10b981', fontWeight: 'bold', fontSize: '1.1rem' }}>Send: {Number(req.net_amount).toLocaleString()} UGX</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button 
                  onClick={() => handleAction(req.id, 'approve')} disabled={processing === req.id}
                  style={{ padding: '12px', background: '#10b981', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', opacity: processing === req.id ? 0.5 : 1 }}
                >
                  {processing === req.id ? 'Processing...' : 'Approve & Send'}
                </button>
                <button 
                  onClick={() => handleAction(req.id, 'reject')} disabled={processing === req.id}
                  style={{ padding: '12px', background: 'transparent', color: '#ef4444', border: '1px solid #ef4444', borderRadius: '8px', fontWeight: 'bold', opacity: processing === req.id ? 0.5 : 1 }}
                >
                  Reject
                </button>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}