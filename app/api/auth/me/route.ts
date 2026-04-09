import { NextRequest, NextResponse } from 'next/server';
import { parseUserSessionValue, getUserCookieName } from '../../../../lib/user-session';
import { getUserById } from '../../../../lib/user-auth';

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
  const user = await getUserById(userSession.userId);
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      generatedSiteIds: user.generatedSiteIds || [],
    },
  });
}
