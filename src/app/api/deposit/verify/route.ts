import { NextResponse } from 'next/server';
import { PesaJet } from '@pesajet/sdk';
import { createClient } from '@supabase/supabase-js';

const pesajet = new PesaJet({
  apiKey: process.env.PESAJET_API_KEY!,
});

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const { transactionId } = await req.json();

    if (!transactionId) throw new Error("Missing transaction ID");

    // 1. Ask PesaJet for the real status
    const payment = await pesajet.payments.get(transactionId);

    // If it's not completed yet, just tell the frontend to keep waiting
    if (payment.status !== 'COMPLETED') {
      return NextResponse.json({ success: false, status: payment.status });
    }

    // 2. It IS completed. Find the deposit in our database.
    // We use .eq('status', 'pending') to ensure we only credit it ONCE.
    const { data: deposit, error } = await supabaseAdmin
      .from('pending_deposits')
      .update({ status: 'completed' })
      .eq('txid', transactionId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error || !deposit) {
      // If no row was updated, it means it was already credited.
      return NextResponse.json({ success: true, message: 'Already processed' });
    }

    // 3. Fetch the user's current balance
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('balance')
      .eq('id', deposit.user_id)
      .single();

    if (!profile) throw new Error("User not found");

    // 4. Credit the EXACT amount they requested (excluding the 3.5% fee)
    await supabaseAdmin
      .from('profiles')
      .update({ balance: Number(profile.balance) + Number(deposit.amount) })
      .eq('id', deposit.user_id);

    // 5. Log the transaction for the history page
    await supabaseAdmin
      .from('transactions')
      .insert({
        user_id: deposit.user_id,
        type: 'deposit',
        amount: deposit.amount,
        status: 'completed'
      });

    return NextResponse.json({ success: true, message: 'Deposit credited successfully' });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}