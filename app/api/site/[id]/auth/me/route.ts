import { NextRequest, NextResponse } from 'next/server';
import { getAdminCookieName } from '../../../../../../lib/site-admin';
import {
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
} from '../../../../../../lib/site-admin-users';

interface RouteContext {
  params: { id: string };
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const cookieValue = req.cookies.get(getAdminCookieName(params.id))?.value;
  const admin = await getAuthenticatedSiteAdminFromCookies(
    params.id,
    cookieValue,
    getMainUserCookieValueFromCookieHeader(req.headers.get('cookie') || '')
  );

  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return NextResponse.json({ admin });
}