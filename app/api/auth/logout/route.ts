import { NextRequest, NextResponse } from 'next/server';
import { getUserCookieName } from '../../../../lib/user-session';

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: getUserCookieName(),
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
  });
  return response;
}
