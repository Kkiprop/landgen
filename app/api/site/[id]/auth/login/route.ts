import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import {
  GeneratedSiteMeta,
  getAdminCookieName,
  verifyAdminPassword,
} from '../../../../../../lib/site-admin';
import { authenticateSiteAdminUser, createLegacyAdminSession } from '../../../../../../lib/site-admin-users';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');

interface RouteContext {
  params: { id: string };
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const metaPath = path.join(GENERATED_ROOT, params.id, 'meta.json');

  try {
    const rawMeta = await fs.readFile(metaPath, 'utf8');
    const meta = JSON.parse(rawMeta) as GeneratedSiteMeta;
    const body = await req.json().catch(() => ({}));
    const password = String(body?.password || '');
    const email = typeof body?.email === 'string' ? body.email : '';
    const passwordHash = meta.admin?.passwordHash;

    if (email.trim()) {
      const authenticated = await authenticateSiteAdminUser(params.id, email, password);
      if (!authenticated) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
      }

      const response = NextResponse.json({ ok: true, admin: { ...authenticated.user, kind: 'user' } });
      response.cookies.set({
        name: getAdminCookieName(params.id),
        value: authenticated.sessionValue,
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 14,
      });

      return response;
    }

    if (passwordHash && !verifyAdminPassword(params.id, password, passwordHash)) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const response = NextResponse.json({
      ok: true,
      admin: {
        id: 'legacy',
        name: 'Site owner',
        email: '',
        role: 'admin',
        isActive: true,
        lastLoginAt: null,
        kind: 'legacy',
      },
    });
    response.cookies.set({
      name: getAdminCookieName(params.id),
      value: createLegacyAdminSession(params.id),
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 14,
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Site not found' }, { status: 404 });
  }
}
