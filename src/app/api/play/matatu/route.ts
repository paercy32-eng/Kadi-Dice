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

    if (!leagueId || !userId) throw new Error("Missing league or user data.");

    const { data: league, error: leagueError } = await supabaseAdmin.from('leagues').select('*').eq('id', leagueId).single();
    if (leagueError || !league) throw new Error("League not found.");

    const { data: profile, error: profileError } = await supabaseAdmin.from('profiles').select('balance').eq('id', userId).single();
    if (profileError || !profile) throw new Error("User profile not found.");

    // --- ACTION: ENTER GAME ---
    if (action === 'enter') {
      if (Number(profile.balance) < Number(league.entry_fee)) throw new Error("Insufficient balance.");
      
      await supabaseAdmin.from('profiles').update({ balance: Number(profile.balance) - Number(league.entry_fee) }).eq('id', userId);
      await supabaseAdmin.from('transactions').insert({ user_id: userId, type: 'entry_fee', amount: league.entry_fee, status: 'completed' });
      
      return NextResponse.json({ success: true, message: 'Entry successful' });
    }

    // --- ACTION: MATCH WIN (Small bonus for winning a single match) ---
    if (action === 'match_win') {
      await supabaseAdmin.from('profiles').update({ balance: Number(profile.balance) + Number(prize) }).eq('id', userId);
      await supabaseAdmin.from('transactions').insert({ user_id: userId, type: 'match_win', amount: prize, status: 'completed' });
      return NextResponse.json({ success: true, message: 'Match winnings credited' });
    }

    // --- ACTION: LEAGUE WIN (Grand Prize) ---
    if (action === 'league_win') {
      await supabaseAdmin.from('profiles').update({ balance: Number(profile.balance) + Number(prize) }).eq('id', userId);
      await supabaseAdmin.from('transactions').insert({ user_id: userId, type: 'game_win', amount: prize, status: 'completed' });
      return NextResponse.json({ success: true, message: 'League winnings credited' });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}