import { NextRequest, NextResponse } from 'next/server';
import { getAdminCookieName } from '../../../../../../../lib/site-admin';
import {
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
  resetSiteAdminUserPassword,
} from '../../../../../../../lib/site-admin-users';

interface RouteContext {
  params: { id: string; userId: string };
}

async function requireAdmin(req: NextRequest, siteId: string) {
  const cookieValue = req.cookies.get(getAdminCookieName(siteId))?.value;
  const admin = await getAuthenticatedSiteAdminFromCookies(
    siteId,
    cookieValue,
    getMainUserCookieValueFromCookieHeader(req.headers.get('cookie') || '')
  );
  return admin?.role === 'admin' ? admin : null;
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
  const admin = await requireAdmin(req, params.id);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const user = await resetSiteAdminUserPassword(params.id, params.userId, String(body?.password || ''));
    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Password reset successfully.', user });
  } catch (error: any) {
    const message = error?.message || 'Unable to reset password.';
    const status = /password/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}