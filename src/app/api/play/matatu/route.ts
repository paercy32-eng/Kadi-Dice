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

    if (!league) throw new Error("League not found");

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
    
    // Log the entry fee transaction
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

    // Shuffle the players so the user isn't always first
    players = players.sort(() => Math.random() - 0.5);

    let userAlive = true;
    let totalWinnings = 0;
    let matchHistory = [];

    // Run elimination rounds until 1 player remains
    let round = 1;
    while (players.length > 1 && userAlive) {
      // Pick a random loser
      const loserIndex = Math.floor(Math.random() * players.length);
      const loser = players[loserIndex];

      // Record the match result
      matchHistory.push({
        round,
        playersRemaining: [...players],
        loser,
        userSurvived: loser !== profile.full_name
      });

      if (loser === profile.full_name) {
        userAlive = false; // User lost
        break;
      } else {
        // User survived, give them a random match win (30 to 500)
        const matchBonus = Math.floor(Math.random() * (league.random_win_max - league.random_win_min + 1)) + league.random_win_min;
        totalWinnings += matchBonus;
        
        // Remove the bot who lost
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

    // 6. Return the simulation to the frontend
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
