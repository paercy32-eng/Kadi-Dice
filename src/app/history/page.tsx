'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function TransactionHistory() {
  const [history, setHistory] = useState<any[]>([]);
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

      // 1. Fetch completed transactions
      const { data: transactions } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', user.id);

      // 2. Fetch pending deposits
      const { data: pendingDeps } = await supabase
        .from('pending_deposits')
        .select('*')
        .eq('user_id', user.id);

      // 3. Combine and format them
      let combined: any[] = [];

      if (transactions) {
        transactions.forEach(tx => combined.push({
          id: tx.id,
          type: tx.type,
          amount: tx.amount,
          status: tx.status,
          date: tx.created_at
        }));
      }

      if (pendingDeps) {
        pendingDeps.forEach(pd => combined.push({
          id: pd.id,
          type: 'deposit',
          amount: pd.amount,
          status: pd.status, // usually 'pending' or 'completed'
          date: pd.created_at
        }));
      }

      // 4. Sort newest first
      combined.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      
      setHistory(combined);
      setLoading(false);
    };
    
    fetchHistory();
  }, [router, supabase]);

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

      {history.length === 0 ? (
        <div style={{ textAlign: 'center', marginTop: '50px', color: '#9ca3af' }}>
          <p>No transactions yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {history.map((item) => {
            let title = '';
            let icon = null;
            let amountColor = '';
            let sign = '';

            if (item.type === 'deposit') {
              title = 'Deposit';
              amountColor = '#10b981'; 
              sign = '+';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2"><path d="M12 5v14M5 12l7 7 7-7"/></svg>;
            } else if (item.type === 'withdraw') {
              title = 'Withdrawal';
              amountColor = '#ef4444'; 
              sign = '-';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg>;
            } else if (item.type === 'entry_fee') {
              title = 'Game Entry';
              amountColor = '#a855f7'; 
              sign = '-';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a855f7" strokeWidth="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>;
            } else if (item.type === 'game_win') {
              title = 'Game Win';
              amountColor = '#fbbf24'; 
              sign = '+';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
            } else {
              title = item.type;
              amountColor = '#fff';
              icon = <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><circle cx="12" cy="12" r="10"/></svg>;
            }

            // Style for pending status
            const isPending = item.status === 'pending';

            return (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#1e1b2e', border: '1px solid #333', padding: '15px', borderRadius: '12px', opacity: isPending ? 0.7 : 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                  <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#0d0b14', display: 'flex', justifyContent: 'center', alignItems: 'center', border: '1px solid #333' }}>
                    {icon}
                  </div>
                  <div>
                    <p style={{ margin: '0 0 3px 0', fontSize: '1rem', fontWeight: 'bold', color: '#fff' }}>{title}</p>
                    <p style={{ margin: 0, fontSize: '0.75rem', color: '#9ca3af' }}>{formatDate(item.date)}</p>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: amountColor }}>
                    {sign}{Number(item.amount).toLocaleString()} UGX
                  </p>
                  <p style={{ margin: '3px 0 0 0', fontSize: '0.7rem', color: isPending ? '#fbbf24' : '#10b981', textTransform: 'uppercase', fontWeight: 'bold' }}>
                    {item.status}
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
