import { NextRequest, NextResponse } from 'next/server';
import { getLanderCollection } from '../../../lib/mongo';
import { parseUserSessionValue, getUserCookieName } from '../../../lib/user-session';

// POST: Add or update user's images array
export async function POST(req: NextRequest) {
  const cookieHeader = req.headers.get('cookie') || '';
  const cookies = Object.fromEntries(cookieHeader.split(';').map(c => {
    const [k, ...v] = c.trim().split('=');
    return [k, v.join('=')];
  }));
  const userSession = parseUserSessionValue(cookies[getUserCookieName()]);
  if (!userSession) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { images } = await req.json();
  if (!Array.isArray(images)) {
    return NextResponse.json({ error: 'Images array required' }, { status: 400 });
  }

  const collection = await getLanderCollection();
  const user = await collection.findOne({ id: userSession.userId });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  // Store images array in user document
  await collection.updateOne(
    { id: userSession.userId },
    { $set: { images, updatedAt: new Date().toISOString() } }
  );

  return NextResponse.json({ ok: true });
}

// GET: Retrieve user's images array
export async function GET(req: NextRequest) {
  const cookieHeader = req.headers.get('cookie') || '';
  const cookies = Object.fromEntries(cookieHeader.split(';').map(c => {
    const [k, ...v] = c.trim().split('=');
    return [k, v.join('=')];
  }));
  const userSession = parseUserSessionValue(cookies[getUserCookieName()]);
  if (!userSession) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const collection = await getLanderCollection();
  const user = await collection.findOne({ id: userSession.userId });
  if (!user) {
    return NextResponse.json({ error: 'User not found' }, { status: 404 });
  }

  return NextResponse.json({ ok: true, images: user.images || [] });
}
