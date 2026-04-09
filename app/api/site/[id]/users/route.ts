import { NextRequest, NextResponse } from 'next/server';
import { getAdminCookieName } from '../../../../../lib/site-admin';
import {
  createSiteAdminUser,
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
  listSiteAdminUsers,
} from '../../../../../lib/site-admin-users';

interface RouteContext {
  params: { id: string };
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

export async function GET(req: NextRequest, { params }: RouteContext) {
  const admin = await requireAdmin(req, params.id);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const users = await listSiteAdminUsers(params.id);
  return NextResponse.json(users);
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const admin = await requireAdmin(req, params.id);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const user = await createSiteAdminUser(params.id, {
      name: String(body?.name || ''),
      email: String(body?.email || ''),
      password: String(body?.password || ''),
      role: String(body?.role || 'editor') as 'admin' | 'editor' | 'support',
      isActive: typeof body?.isActive === 'boolean' ? body.isActive : true,
    });

    return NextResponse.json(user, { status: 201 });
  } catch (error: any) {
    const message = error?.message || 'Unable to create user.';
    const status = /already exists|required|password|invalid role/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}