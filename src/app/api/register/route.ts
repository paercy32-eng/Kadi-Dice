import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { name, phone, password } = await req.json();

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    // Convert Name to a fake email for Supabase Auth (e.g., "John Doe" -> johndoe@kadidice.com)
    const cleanName = name.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
    const email = `${cleanName}@kadidice.com`;

    // Create user securely
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: email,
      password: password,
      email_confirm: true, 
      user_metadata: {
        full_name: name,
        phone: phone,
      }
    });

    if (authError) throw authError;

    return NextResponse.json({ success: true, message: 'User created successfully' });

  } catch (error: any) {
    console.error('Registration error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
}
