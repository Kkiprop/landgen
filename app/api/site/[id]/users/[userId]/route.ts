import { NextRequest, NextResponse } from 'next/server';
import { getAdminCookieName } from '../../../../../../lib/site-admin';
import {
  deleteSiteAdminUser,
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
  updateSiteAdminUser,
} from '../../../../../../lib/site-admin-users';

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
    const user = await updateSiteAdminUser(params.id, params.userId, {
      name: typeof body?.name === 'string' ? body.name : undefined,
      email: typeof body?.email === 'string' ? body.email : undefined,
      role: typeof body?.role === 'string' ? (body.role as 'admin' | 'editor' | 'support') : undefined,
      isActive: typeof body?.isActive === 'boolean' ? body.isActive : undefined,
      password: typeof body?.password === 'string' && body.password ? body.password : undefined,
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error: any) {
    const message = error?.message || 'Unable to update user.';
    const status = /already exists|required|password|invalid role|at least one active administrator/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
  const admin = await requireAdmin(req, params.id);
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (admin.kind === 'user' && admin.id === params.userId) {
    return NextResponse.json({ error: 'You cannot delete the account you are signed in with.' }, { status: 400 });
  }

  try {
    const deleted = await deleteSiteAdminUser(params.id, params.userId);
    if (!deleted) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return new NextResponse(null, { status: 204 });
  } catch (error: any) {
    const message = error?.message || 'Unable to delete user.';
    const status = /at least one active administrator/i.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}