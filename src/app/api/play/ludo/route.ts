import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

export async function POST(req: Request) {
  try {
    const { leagueId, userId } = await req.json();

    // 1. Fetch League Details
    const { data: league } = await supabaseAdmin
      .from('leagues')
      .select('*')
      .eq('id', leagueId)
      .single();

    if (!league || league.game_type !== 'Ludo') throw new Error("Ludo League not found");

    // 2. Fetch User and check balance
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('balance, full_name')
      .eq('id', userId)
      .single();

    if (!profile) throw new Error("User not found");
    if (profile.balance < league.entry_fee) throw new Error("Insufficient balance to enter this league.");

    // 3. Deduct Entry Fee
    const newBalance = profile.balance - league.entry_fee;
    await supabaseAdmin.from('profiles').update({ balance: newBalance }).eq('id', userId);
    
    await supabaseAdmin.from('transactions').insert({
      user_id: userId,
      type: 'entry_fee',
      amount: league.entry_fee,
      status: 'completed'
    });

    // 4. Generate Bots and Run Simulation
    const totalPlayers = league.max_players;
    let players: string[] = [profile.full_name];
    
    // Add bots
    for (let i = 1; i < totalPlayers; i++) {
      players.push(`Bot ${Math.floor(Math.random() * 1000)}`);
    }

    // Shuffle players
    players = players.sort(() => Math.random() - 0.5);

    let userAlive = true;
    let totalWinnings = 0;
    let matchHistory = [];

    // Run elimination rounds (Rolling the dice)
    let round = 1;
    while (players.length > 1 && userAlive) {
      // Pick a random loser based on the dice roll
      const loserIndex = Math.floor(Math.random() * players.length);
      const loser = players[loserIndex];

      matchHistory.push({
        round,
        playersRemaining: [...players],
        loser,
        userSurvived: loser !== profile.full_name
      });

      if (loser === profile.full_name) {
        userAlive = false; 
        break;
      } else {
        // User survived, give them a random match win
        const matchBonus = Math.floor(Math.random() * (league.random_win_max - league.random_win_min + 1)) + league.random_win_min;
        totalWinnings += matchBonus;
        
        players.splice(loserIndex, 1);
        round++;
      }
    }

    // If user survived all matches, they win the final prize
    if (userAlive) {
      totalWinnings += league.final_prize;
    }

    // 5. Pay out the winnings
    if (totalWinnings > 0) {
      const finalBalance = newBalance + totalWinnings;
      await supabaseAdmin.from('profiles').update({ balance: finalBalance }).eq('id', userId);
      
      await supabaseAdmin.from('transactions').insert({
        user_id: userId,
        type: 'game_win',
        amount: totalWinnings,
        status: 'completed'
      });
    }

    return NextResponse.json({
      success: true,
      entryFee: league.entry_fee,
      totalWinnings,
      userAlive,
      matchHistory
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
