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

    // Ask PesaJet for the status
    const payment = await pesajet.payments.get(transactionId);
    
    // 🚨 LOG EXACTLY WHAT PESAJET RETURNS
    console.log("PesaJet Get Response:", payment);

    const rawStatus = String(payment.status).toUpperCase();

    // Check if completed (accept multiple variations)
    const isPaid = rawStatus === 'COMPLETED' || rawStatus === 'SUCCESSFUL' || rawStatus === 'SUCCESS';

    if (!isPaid) {
      // Return the raw status to the frontend so we can see it!
      return NextResponse.json({ success: false, status: rawStatus });
    }

    // Mark deposit as completed
    const { data: deposit, error } = await supabaseAdmin
      .from('pending_deposits')
      .update({ status: 'completed' })
      .eq('txid', transactionId)
      .eq('status', 'pending')
      .select()
      .single();

    if (error || !deposit) {
      return NextResponse.json({ success: true, message: 'Already processed' });
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('balance')
      .eq('id', deposit.user_id)
      .single();

    if (!profile) throw new Error("User not found");

    await supabaseAdmin
      .from('profiles')
      .update({ balance: Number(profile.balance) + Number(deposit.amount) })
      .eq('id', deposit.user_id);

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
