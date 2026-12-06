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

    // 1. Ask PesaJet for the status
    const payment = await pesajet.payments.get(transactionId);
    const status = String(payment.status).toUpperCase();

    console.log(`Verifying ${transactionId}. Status: ${status}`);

    // 2. Check if completed
    if (status !== 'COMPLETED' && status !== 'SUCCESSFUL') {
      return NextResponse.json({ success: false, status: status });
    }

    // 3. Mark deposit as completed (only if it's still pending)
    const { data: deposit, error } = await supabaseAdmin
      .from('pending_deposits')
      .update({ status: 'completed' })
      .eq('txid', transactionId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error || !deposit) {
      // If no row updated, it was already processed
      return NextResponse.json({ success: true, message: 'Already processed' });
    }

    // 4. Fetch user profile
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('balance')
      .eq('id', deposit.user_id)
      .single();

    if (!profile) throw new Error("User not found");

    // 5. Credit the balance
    await supabaseAdmin
      .from('profiles')
      .update({ balance: Number(profile.balance) + Number(deposit.amount) })
      .eq('id', deposit.user_id);

    // 6. Log the transaction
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
    console.error("Verify Error:", error.message);
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}