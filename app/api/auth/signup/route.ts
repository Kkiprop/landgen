import { NextRequest, NextResponse } from 'next/server';
import { getLanderCollection } from '../../../../lib/mongo';
import { createUserSessionValue, getUserCookieName } from '../../../../lib/user-session';
import { hashUserPassword, normalizeUserEmail, type LanderUserRecord } from '../../../../lib/user-auth';

export async function POST(req: NextRequest) {
  const { email, password, name } = await req.json();
  if (!email || !password || !name) {
    return NextResponse.json({ error: 'Name, email, and password are required.' }, { status: 400 });
  }
  const collection = await getLanderCollection<LanderUserRecord>();
  const normalizedEmail = normalizeUserEmail(email);
  const existing = await collection.findOne({ email: normalizedEmail });
  if (existing) {
    return NextResponse.json({ error: 'Email is already registered.' }, { status: 409 });
  }
  const passwordHash = hashUserPassword(normalizedEmail, password);
  const now = new Date().toISOString();
  const user: LanderUserRecord & { role: string } = {
    id: crypto.randomUUID(),
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    role: 'user',
    generatedSiteIds: [],
  };
  await collection.insertOne(user);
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
