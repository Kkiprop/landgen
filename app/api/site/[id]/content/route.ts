import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import {
  GeneratedSiteMeta,
  getAdminCookieName,
} from '../../../../../lib/site-admin';
import { isReactViteBlockOutput, syncReactViteGeneratedSite } from '../../../../../lib/generated-site';
import {
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
} from '../../../../../lib/site-admin-users';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');

interface RouteContext {
  params: { id: string };
}

async function ensureAuthorized(req: NextRequest, siteId: string) {
  const metaPath = path.join(GENERATED_ROOT, siteId, 'meta.json');
  const rawMeta = await fs.readFile(metaPath, 'utf8');
  const meta = JSON.parse(rawMeta) as GeneratedSiteMeta;
  const cookieValue = req.cookies.get(getAdminCookieName(siteId))?.value;
  const admin = await getAuthenticatedSiteAdminFromCookies(
    siteId,
    cookieValue,
    getMainUserCookieValueFromCookieHeader(req.headers.get('cookie') || '')
  );
  const allowed = Boolean(admin && (admin.role === 'admin' || admin.role === 'editor'));

  return { meta, allowed, admin };
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  const siteDir = path.join(GENERATED_ROOT, params.id);
  const contentPath = path.join(siteDir, 'content.json');

  try {
    const { allowed } = await ensureAuthorized(req, params.id);
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const raw = await fs.readFile(contentPath, 'utf8');
    const data = JSON.parse(raw);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Content not found' }, { status: 404 });
  }
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
  const siteDir = path.join(GENERATED_ROOT, params.id);
  const contentPath = path.join(siteDir, 'content.json');

  try {
    const { allowed, meta } = await ensureAuthorized(req, params.id);
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();

    await fs.mkdir(siteDir, { recursive: true });
    await fs.writeFile(contentPath, JSON.stringify(body, null, 2), 'utf8');

    if (isReactViteBlockOutput(meta)) {
      await syncReactViteGeneratedSite(siteDir, body, meta);
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to save content' },
      { status: 500 }
    );
  }
}
