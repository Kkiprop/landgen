import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import {
  createAdminPassword,
  GeneratedSiteMeta,
  getAdminCookieName,
  hashAdminPassword,
} from '../../../../../../lib/site-admin';
import {
  createLegacyAdminSession,
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
} from '../../../../../../lib/site-admin-users';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');

interface RouteContext {
  params: { id: string };
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  const metaPath = path.join(GENERATED_ROOT, params.id, 'meta.json');

  try {
    const rawMeta = await fs.readFile(metaPath, 'utf8');
    const meta = JSON.parse(rawMeta) as GeneratedSiteMeta;
    const cookieValue = req.cookies.get(getAdminCookieName(params.id))?.value;
    const admin = await getAuthenticatedSiteAdminFromCookies(
      params.id,
      cookieValue,
      getMainUserCookieValueFromCookieHeader(req.headers.get('cookie') || '')
    );
    const allowed = admin?.role === 'admin';

    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const nextPassword = createAdminPassword();
    const nextPasswordHash = hashAdminPassword(params.id, nextPassword);
    const nextMeta: GeneratedSiteMeta = {
      ...meta,
      admin: {
        ...(meta.admin || {}),
        passwordHash: nextPasswordHash,
      },
    };

    await fs.writeFile(metaPath, JSON.stringify(nextMeta, null, 2), 'utf8');

    const response = NextResponse.json({ ok: true, adminPassword: nextPassword });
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
