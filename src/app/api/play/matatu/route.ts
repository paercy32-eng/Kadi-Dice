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

    // 1. Check if the data actually arrived
    if (!leagueId || !userId) {
      throw new Error(`Missing data. LeagueId: ${leagueId}, UserId: ${userId}`);
    }

    // 2. Fetch League Details (with detailed error)
    const { data: league, error: leagueError } = await supabaseAdmin
      .from('leagues')
      .select('*')
      .eq('id', leagueId)
      .single();

    if (leagueError) {
      throw new Error(`DB Error finding league: ${leagueError.message}`);
    }
    if (!league) {
      throw new Error(`League not found for ID: ${leagueId}`);
    }

    // 3. Fetch User
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('balance')
      .eq('id', userId)
      .single();

    if (profileError) {
      throw new Error(`DB Error finding user: ${profileError.message}`);
    }
    if (!profile) {
      throw new Error("User not found.");
    }

    // --- HANDLE ENTRY ---
    if (action === 'enter') {
      if (Number(profile.balance) < Number(league.entry_fee)) {
        throw new Error(`Insufficient balance. You have ${profile.balance}, need ${league.entry_fee}.`);
      }
      
      // Deduct fee
      await supabaseAdmin.from('profiles').update({ balance: Number(profile.balance) - Number(league.entry_fee) }).eq('id', userId);
      
      // Log transaction
      await supabaseAdmin.from('transactions').insert({ user_id: userId, type: 'entry_fee', amount: league.entry_fee, status: 'completed' });
      
      return NextResponse.json({ success: true, message: 'Entry successful' });
    }

    // --- HANDLE WIN ---
    if (action === 'win') {
      await supabaseAdmin.from('profiles').update({ balance: Number(profile.balance) + Number(prize) }).eq('id', userId);
      await supabaseAdmin.from('transactions').insert({ user_id: userId, type: 'game_win', amount: prize, status: 'completed' });
      
      return NextResponse.json({ success: true, message: 'Winnings credited' });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });

  } catch (error: any) {
    console.error("API Error:", error.message);
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
