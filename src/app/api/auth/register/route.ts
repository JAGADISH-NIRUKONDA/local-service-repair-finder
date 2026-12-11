import { NextRequest, NextResponse } from 'next/server';
import {
  EmailAlreadyRegisteredError,
  registerCustomerAccount,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400 }
    );
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json(
      { error: 'Registration details are required.' },
      { status: 400 }
    );
  }

  const { name, email, password } = body as Record<string, unknown>;
  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    return NextResponse.json(
      { error: 'Name, email, and password are required.' },
      { status: 400 }
    );
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (normalizedName.length < 2 || normalizedName.length > 80) {
    return NextResponse.json(
      { error: 'Name must be between 2 and 80 characters.' },
      { status: 400 }
    );
  }
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return NextResponse.json(
      { error: 'Enter a valid email address.' },
      { status: 400 }
    );
  }
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: 'Password must be between 8 and 128 characters.' },
      { status: 400 }
    );
  }

  try {
    await registerCustomerAccount({
      name: normalizedName,
      email: normalizedEmail,
      password,
    });
    return NextResponse.json(
      { message: 'Account created successfully.' },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof EmailAlreadyRegisteredError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }

    console.error('Customer registration failed:', error);
    return NextResponse.json(
      { error: 'Unable to create your account right now. Please try again.' },
      { status: 500 }
    );
  }
}
