import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function POST(req: Request) {
  try {
    const { leagueId, userId, action, prize } = await req.json();

    // 1. Fetch League Details
    const { data: league } = await supabaseAdmin.from('leagues').select('*').eq('id', leagueId).single();
    if (!league) throw new Error("League not found");

    // 2. Fetch User
    const { data: profile } = await supabaseAdmin.from('profiles').select('balance').eq('id', userId).single();
    if (!profile) throw new Error("User not found");

    // --- HANDLE ENTRY ---
    if (action === 'enter') {
      if (profile.balance < league.entry_fee) throw new Error("Insufficient balance.");
      
      await supabaseAdmin.from('profiles').update({ balance: profile.balance - league.entry_fee }).eq('id', userId);
      await supabaseAdmin.from('transactions').insert({ user_id: userId, type: 'entry_fee', amount: league.entry_fee, status: 'completed' });
      
      return NextResponse.json({ success: true, message: 'Entry successful' });
    }

    // --- HANDLE WIN ---
    if (action === 'win') {
      await supabaseAdmin.from('profiles').update({ balance: profile.balance + prize }).eq('id', userId);
      await supabaseAdmin.from('transactions').insert({ user_id: userId, type: 'game_win', amount: prize, status: 'completed' });
      
      return NextResponse.json({ success: true, message: 'Winnings credited' });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}