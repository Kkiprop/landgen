import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import {
  GeneratedSiteMeta,
  getAdminCookieName,
} from '../../../../../lib/site-admin';
import { createSiteInquiry, readSiteInquiries } from '../../../../../lib/site-inquiries';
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
  const allowed = Boolean(admin && (admin.role === 'admin' || admin.role === 'support'));

  return { meta, allowed };
}

export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const { allowed } = await ensureAuthorized(req, params.id);
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const inquiries = await readSiteInquiries(params.id);
    return NextResponse.json(inquiries);
  } catch {
    return NextResponse.json({ error: 'Unable to load inquiries' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const siteDir = path.join(GENERATED_ROOT, params.id);
    await fs.access(siteDir);

    const body = await req.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const email = typeof body?.email === 'string' ? body.email.trim() : '';
    const message = typeof body?.message === 'string' ? body.message.trim() : '';

    if (!name || !message || (!email && !(typeof body?.phone === 'string' && body.phone.trim()))) {
      return NextResponse.json(
        { error: 'Name, message, and either email or phone are required.' },
        { status: 400 }
      );
    }

    const inquiry = await createSiteInquiry(params.id, {
      name,
      email,
      phone: typeof body?.phone === 'string' ? body.phone : undefined,
      company: typeof body?.company === 'string' ? body.company : undefined,
      location: typeof body?.location === 'string' ? body.location : undefined,
      message,
      sourcePath: typeof body?.sourcePath === 'string' ? body.sourcePath : undefined,
      extraFields:
        body?.extraFields && typeof body.extraFields === 'object' && !Array.isArray(body.extraFields)
          ? body.extraFields
          : undefined,
    });

    return NextResponse.json(
      { message: 'Inquiry submitted successfully.', inquiry },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: 'Unable to submit inquiry.' }, { status: 500 });
  }
}