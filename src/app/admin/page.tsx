'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminDashboard() {
  const [loading, setLoading] = useState(true);
  const [kpis, setKpis] = useState({ users: 0, deposited: 0, withdrawn: 0, entryFees: 0, activeGames: 0 });
  
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const checkAdminAndFetchData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push('/login');
        return;
      }

      // Check role with detailed logging
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role, full_name')
        .eq('id', user.id)
        .single();

      console.log("Logged in User ID:", user.id);
      console.log("Profile Data from DB:", profile);

      if (error || profile?.role !== 'admin') {
        alert(`Access Denied.\n\nYour registered name is: ${profile?.full_name || 'Unknown'}\nYour role in database is: ${profile?.role || 'No Role'}\n\nPlease ensure you logged in with the correct Admin account.`);
        router.push('/dashboard');
        return;
      }

      // Fetch KPIs
      const [usersRes, depositsRes, withdrawalsRes, feesRes, activeRes] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('transactions').select('amount').eq('type', 'deposit'),
        supabase.from('transactions').select('amount').eq('type', 'withdraw').eq('status', 'completed'),
        supabase.from('transactions').select('amount').eq('type', 'entry_fee'),
        supabase.from('matches').select('*', { count: 'exact', head: true }).eq('status', 'active')
      ]);

      const totalDep = depositsRes.data?.reduce((sum, tx) => sum + Number(tx.amount), 0) || 0;
      const totalWithd = withdrawalsRes.data?.reduce((sum, tx) => sum + Number(tx.amount), 0) || 0;
      const totalFees = feesRes.data?.reduce((sum, tx) => sum + Number(tx.amount), 0) || 0;

      setKpis({
        users: usersRes.count || 0,
        deposited: totalDep,
        withdrawn: totalWithd,
        entryFees: totalFees,
        activeGames: activeRes.count || 0
      });
      
      setLoading(false);
    };
    checkAdminAndFetchData();
  }, [router, supabase]);

  if (loading) return <div style={{ color: '#a855f7', padding: '50px', textAlign: 'center', backgroundColor: '#0d0b14', minHeight: '100vh' }}>Checking Admin Access...</div>;

  return (
    <div style={{ backgroundColor: '#0d0b14', minHeight: '100vh', color: 'white', padding: '20px' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ fontFamily: 'Playfair Display, serif', fontSize: '1.8rem', color: '#a855f7', margin: 0 }}>Admin Panel</h1>
        <button onClick={() => router.push('/dashboard')} style={{ background: 'transparent', border: '1px solid #ef4444', color: '#ef4444', padding: '8px 15px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: 'bold' }}>Exit</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '30px' }}>
        <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '0.8rem', color: '#9ca3af' }}>Total Users</p>
          <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#fff' }}>{kpis.users}</h2>
        </div>
        
        <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '0.8rem', color: '#9ca3af' }}>Currently Playing</p>
          <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#10b981' }}>{kpis.activeGames}</h2>
        </div>

        <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '0.8rem', color: '#9ca3af' }}>Total Deposited</p>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#a855f7' }}>{kpis.deposited.toLocaleString()} UGX</h2>
        </div>

        <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '12px', border: '1px solid #333' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '0.8rem', color: '#9ca3af' }}>Total Withdrawn</p>
          <h2 style={{ margin: 0, fontSize: '1.5rem', color: '#ef4444' }}>{kpis.withdrawn.toLocaleString()} UGX</h2>
        </div>

        <div style={{ background: '#1e1b2e', padding: '20px', borderRadius: '12px', border: '1px solid #333', gridColumn: 'span 2' }}>
          <p style={{ margin: '0 0 5px 0', fontSize: '0.8rem', color: '#9ca3af' }}>Total Used for Playing (Entry Fees)</p>
          <h2 style={{ margin: 0, fontSize: '1.8rem', color: '#fbbf24' }}>{kpis.entryFees.toLocaleString()} UGX</h2>
        </div>
      </div>

      <h2 style={{ fontSize: '1.2rem', marginBottom: '15px' }}>Management</h2>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        <Link href="/admin/users" style={{ textDecoration: 'none' }}>
          <div style={{ background: '#1e1b2e', border: '1px solid #a855f7', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '2rem' }}>👥</span>
            <div>
              <h3 style={{ margin: 0, color: '#fff' }}>Manage Users</h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#9ca3af' }}>Adjust balances and view users</p>
            </div>
          </div>
        </Link>

        <Link href="/admin/withdrawals" style={{ textDecoration: 'none' }}>
          <div style={{ background: '#1e1b2e', border: '1px solid #fbbf24', borderRadius: '12px', padding: '20px', display: 'flex', alignItems: 'center', gap: '15px' }}>
            <span style={{ fontSize: '2rem' }}>💸</span>
            <div>
              <h3 style={{ margin: 0, color: '#fff' }}>Withdrawals</h3>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#9ca3af' }}>Approve pending payouts</p>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}