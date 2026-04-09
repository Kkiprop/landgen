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
  const allowed = Boolean(admin);

  return { meta, allowed, admin };
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const { meta, allowed } = await ensureAuthorized(req, params.id);
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    return NextResponse.json({
      id: meta.id,
      createdAt: meta.createdAt,
      prompt: meta.prompt,
      debug: meta.debug,
    });
  } catch {
    return NextResponse.json({ error: 'Site metadata not found' }, { status: 404 });
  }
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
  const siteDir = path.join(GENERATED_ROOT, params.id);
  const metaPath = path.join(siteDir, 'meta.json');
  const contentPath = path.join(siteDir, 'content.json');

  try {
    const { meta, allowed, admin } = await ensureAuthorized(req, params.id);
    if (!allowed || !admin || (admin.role !== 'admin' && admin.role !== 'editor')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const sectionOrder = Array.isArray(body?.sectionOrder)
      ? body.sectionOrder.map((value: unknown) => String(value)).filter(Boolean)
      : null;

    if (!sectionOrder) {
      return NextResponse.json({ error: 'sectionOrder is required' }, { status: 400 });
    }

    const nextMeta: GeneratedSiteMeta = {
      ...meta,
      debug: {
        ...meta.debug,
        sectionOrder,
      },
    };

    await fs.writeFile(metaPath, JSON.stringify(nextMeta, null, 2), 'utf8');

    if (isReactViteBlockOutput(nextMeta)) {
      const rawContent = JSON.parse(await fs.readFile(contentPath, 'utf8'));
      await syncReactViteGeneratedSite(siteDir, rawContent, nextMeta);
    }

    return NextResponse.json({
      id: nextMeta.id,
      createdAt: nextMeta.createdAt,
      prompt: nextMeta.prompt,
      debug: nextMeta.debug,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'Failed to save site metadata' }, { status: 500 });
  }
}