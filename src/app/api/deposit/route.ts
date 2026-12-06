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
    const { amount, phone, userId } = await req.json();

    if (!amount || amount < 500) throw new Error("Minimum deposit is 500 UGX.");
    
    const fee = amount * 0.035;
    const totalPaid = Math.ceil(amount + fee);

    let formattedPhone = phone.trim();
    if (formattedPhone.startsWith('0')) formattedPhone = '+256' + formattedPhone.substring(1);
    
    let provider = pesajet.utils.detectProvider(formattedPhone) || 'mtn'; 

    const reference = crypto.randomUUID();

    const payment = await pesajet.payments.create({
      type: 'COLLECTION',
      amount: totalPaid,
      currency: 'UGX',
      phoneNumber: formattedPhone,
      provider: provider,
      reference: reference,
      description: 'Kadi & Dice Deposit'
    });

    // Save PesaJet's transactionId to the DB
    const { error: dbError } = await supabaseAdmin.from('pending_deposits').insert({
      user_id: userId,
      amount: amount, 
      total_paid: totalPaid, 
      txid: payment.transactionId, 
      status: 'pending'
    });

    if (dbError) throw new Error("Failed to save deposit record: " + dbError.message);

    return NextResponse.json({ success: true, transactionId: payment.transactionId });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
