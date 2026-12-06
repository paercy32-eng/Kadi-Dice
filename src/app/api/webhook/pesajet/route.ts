import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { PesaJet } from '@pesajet/sdk';

const pesajet = new PesaJet({
  apiKey: process.env.PESAJET_API_KEY!,
  webhookSecret: process.env.PESAJET_WEBHOOK_SECRET!,
});

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const rawBody = await req.text();
    const payload = JSON.parse(rawBody);
    const signature = req.headers.get('x-webhook-signature') as string;

    // 1. Verify Signature
    const isValid = pesajet.webhooks.verify(payload, signature);
    if (!isValid) return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });

    // 2. Check if payment completed
    if (payload.event === 'payment.completed' && payload.status === 'COMPLETED') {
      const txId = payload.transactionId;

      // 3. Find the pending deposit (and update status atomically)
      const { data: deposit } = await supabaseAdmin
        .from('pending_deposits')
        .update({ status: 'completed' })
        .eq('txid', txId)
        .eq('status', 'pending')
        .select()
        .single();

      if (deposit) {
        // 4. Fetch User profile
        const { data: profile } = await supabaseAdmin
          .from('profiles')
          .select('balance')
          .eq('id', deposit.user_id)
          .single();

        // 5. Credit the EXACT amount they requested (excluding the fee)
        if (profile) {
          await supabaseAdmin.from('profiles').update({
            balance: Number(profile.balance) + Number(deposit.amount)
          }).eq('id', deposit.user_id);

          await supabaseAdmin.from('transactions').insert({
            user_id: deposit.user_id,
            type: 'deposit',
            amount: deposit.amount,
            status: 'completed'
          });
        }
      }
    }

    return NextResponse.json({ received: true });

  } catch (error: any) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}