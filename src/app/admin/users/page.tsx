'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function ManageUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const supabase = createClient();
  const router = useRouter();

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (data) setUsers(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const adjustBalance = async (userId: string, currentBalance: number, amount: string) => {
    const numAmount = Number(amount);
    if (!numAmount || isNaN(numAmount)) return;

    const newBalance = currentBalance + numAmount;
    if (newBalance < 0) return alert("Balance cannot go below 0");

    try {
      // 1. Update Profile
      await supabase.from('profiles').update({ balance: newBalance }).eq('id', userId);
      
      // 2. Log Transaction
      await supabase.from('transactions').insert({
        user_id: userId,
        type: numAmount > 0 ? 'admin_credit' : 'admin_debit',
        amount: Math.abs(numAmount),
        status: 'completed'
      });

      alert('Balance updated successfully!');
      fetchUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const filteredUsers = users.filter(u => (u.phone || '').includes(search) || (u.full_name || '').toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div style={{ color: 'white', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', minHeight: '100vh' }}>Loading...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '20px' }}>
        <button onClick={() => router.push('/admin')} style={{ background: 'none', border: 'none', color: '#a855f7', cursor: 'pointer', marginRight: '15px' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
        </button>
        <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Manage Users</h1>
      </div>

      <input 
        type="text" placeholder="Search by phone or name..." 
        value={search} onChange={(e) => setSearch(e.target.value)}
        style={{ width: '100%', padding: '15px', borderRadius: '8px', border: '1px solid #333', background: '#1e1b2e', color: '#fff', marginBottom: '20px' }}
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        {filteredUsers.map(user => (
          <div key={user.id} style={{ background: '#1e1b2e', border: '1px solid #333', borderRadius: '12px', padding: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div>
                <h3 style={{ margin: '0 0 5px 0' }}>{user.full_name || 'No Name'}</h3>
                <p style={{ margin: 0, color: '#9ca3af', fontSize: '0.8rem' }}>{user.phone}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <p style={{ margin: '0 0 5px 0', color: '#9ca3af', fontSize: '0.8rem' }}>Balance</p>
                <p style={{ margin: 0, color: '#fbbf24', fontWeight: 'bold' }}>{Number(user.balance).toLocaleString()} UGX</p>
              </div>
            </div>

            {/* Adjust Balance Input */}
            <div style={{ display: 'flex', gap: '10px' }}>
              <input 
                type="number" placeholder="e.g. 5000 or -5000" id={`adj-${user.id}`}
                style={{ flex: 1, padding: '10px', borderRadius: '8px', border: '1px solid #333', background: '#0d0b14', color: '#fff' }}
              />
              <button 
                onClick={() => {
                  const el = document.getElementById(`adj-${user.id}`) as HTMLInputElement;
                  adjustBalance(user.id, Number(user.balance), el.value);
                  el.value = '';
                }}
                style={{ padding: '10px 20px', background: '#a855f7', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold' }}
              >
                Adjust
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}