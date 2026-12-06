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
    const { withdrawalId, action } = await req.json();

    // 1. Fetch the withdrawal request
    const { data: withdrawal } = await supabaseAdmin
      .from('withdrawals')
      .select('*')
      .eq('id', withdrawalId)
      .single();

    if (!withdrawal || withdrawal.status !== 'pending') {
      throw new Error("Invalid or already processed request.");
    }

    // If Admin Rejects -> Refund User and Exit
    if (action === 'reject') {
      await supabaseAdmin.from('withdrawals').update({ status: 'rejected' }).eq('id', withdrawalId);
      
      const { data: profile } = await supabaseAdmin.from('profiles').select('balance').eq('id', withdrawal.user_id).single();
      await supabaseAdmin.from('profiles').update({ balance: Number(profile?.balance || 0) + Number(withdrawal.amount) }).eq('id', withdrawal.user_id);
      
      return NextResponse.json({ success: true, message: 'Rejected and refunded' });
    }

    // If Admin Approves -> Send via PesaJet
    if (action === 'approve') {
      let formattedPhone = withdrawal.phone.trim();
      if (formattedPhone.startsWith('0')) formattedPhone = '+256' + formattedPhone.substring(1);

      let provider = pesajet.utils.detectProvider(formattedPhone) || 'mtn';

      // Trigger PesaJet DISBURSEMENT
      const payout = await pesajet.payments.create({
        type: 'DISBURSEMENT',
        amount: withdrawal.net_amount, // Sending the Net Amount
        currency: 'UGX',
        phoneNumber: formattedPhone,
        provider: provider,
        reference: `WD-${withdrawal.id.substring(0, 8)}`,
        description: 'Kadi & Dice Withdrawal'
      });

      // Mark as approved
      await supabaseAdmin.from('withdrawals').update({ status: 'approved' }).eq('id', withdrawalId);
      
      // Log transaction
      await supabaseAdmin.from('transactions').insert({
        user_id: withdrawal.user_id,
        type: 'withdraw',
        amount: withdrawal.amount,
        status: 'completed'
      });

      return NextResponse.json({ success: true, message: 'Payout sent successfully' });
    }

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}