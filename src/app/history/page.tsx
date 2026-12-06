'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function TransactionHistory() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const fetchHistory = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }

      // Fetch all transactions for this user, newest first
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (data) setTransactions(data);
      setLoading(false);
    };
    
    fetchHistory();
  }, [router, supabase]);

  // Helper to format date nicely (e.g. "Dec 6, 14:30")
  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ', ' + 
           d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', minHeight: '100vh', backgroundColor: '#0d0b14' }}>Loading History...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/dashboard')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.5rem', margin: 0 }}>Transaction History</h1>
      </div>

      {transactions.length === 0 ? (
        <div style={{ textAlign: 'center', marginTop: '50px', color: '#9ca3af' }}>
          <p>No transactions yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {transactions.map((tx) => {
            // Determine styles based on transaction type
            let title = '';
            let icon = null;
            let amountColor = '';
            let sign = '';

            if (tx.type === 'deposit') {
              title = 'Deposit';
              amountColor = '#10b981'; // Green
              sign = '+';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><path d="M12 5v14M5 12l7 7 7-7"/></svg>;
            } else if (tx.type === 'withdraw') {
              title = 'Withdrawal';
              amountColor = '#ef4444'; // Red
              sign = '-';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg>;
            } else if (tx.type === 'entry_fee') {
              title = 'Game Entry';
              amountColor = '#a855f7'; // Purple
              sign = '-';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>;
            } else if (tx.type === 'game_win') {
              title = 'Game Win';
              amountColor = '#fbbf24'; // Gold
              sign = '+';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
            } else {
              title = tx.type;
              amountColor = '#fff';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg>;
            }

            return (
              <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1e1b2e', border: '1px solid #333', padding: '15px', borderRadius: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#0d0b14', display: 'flex', justifyContent: 'center', alignItems: 'center', border: '1px solid #333' }}>
                    {icon}
                  </div>
                  <div>
                    <p style={{ margin: '0 0 3px 0', fontSize: '1rem', fontWeight: 'bold', color: '#fff' }}>{title}</p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#9ca3af' }}>{formatDate(tx.created_at)}</p>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: amountColor }}>
                    {sign}{Number(tx.amount).toLocaleString()} UGX
                  </p>
                  <p style={{ margin: '3px 0 0 0', fontSize: '0.7rem', color: tx.status === 'completed' ? '#10b981' : '#fbbf24', textTransform: 'capitalize' }}>
                    {tx.status}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
