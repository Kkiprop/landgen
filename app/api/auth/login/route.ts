import { NextRequest, NextResponse } from 'next/server';
import { getLanderCollection } from '../../../../lib/mongo';
import { createUserSessionValue, getUserCookieName } from '../../../../lib/user-session';
import { normalizeUserEmail, verifyUserPassword, type LanderUserRecord } from '../../../../lib/user-auth';

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
  }
  const collection = await getLanderCollection<LanderUserRecord>();
  const user = await collection.findOne({ email: normalizeUserEmail(email), isActive: true });
  if (!user) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }
  if (!verifyUserPassword(user, password)) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }
  const sessionValue = createUserSessionValue({ kind: 'user', userId: user.id, email: user.email, password });
  const response = NextResponse.json({ ok: true, user: { id: user.id, email: user.email, name: user.name } });
  response.cookies.set({
    name: getUserCookieName(),
    value: sessionValue,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}
