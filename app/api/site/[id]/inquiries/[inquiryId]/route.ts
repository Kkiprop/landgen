import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import {
  GeneratedSiteMeta,
  getAdminCookieName,
} from '../../../../../../lib/site-admin';
import {
  GeneratedSiteInquiryStatus,
  updateSiteInquiryStatus,
} from '../../../../../../lib/site-inquiries';
import {
  getAuthenticatedSiteAdminFromCookies,
  getMainUserCookieValueFromCookieHeader,
} from '../../../../../../lib/site-admin-users';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');
const allowedStatuses = new Set<GeneratedSiteInquiryStatus>(['new', 'read', 'resolved']);

interface RouteContext {
  params: { id: string; inquiryId: string };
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

  return { allowed };
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
  try {
    const { allowed } = await ensureAuthorized(req, params.id);
    if (!allowed) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const status = body?.status as GeneratedSiteInquiryStatus;

    if (!allowedStatuses.has(status)) {
      return NextResponse.json({ error: 'Invalid inquiry status.' }, { status: 400 });
    }

    const inquiry = await updateSiteInquiryStatus(params.id, params.inquiryId, status);
    if (!inquiry) {
      return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 });
    }

    return NextResponse.json(inquiry);
  } catch {
    return NextResponse.json({ error: 'Unable to update inquiry.' }, { status: 500 });
  }
}