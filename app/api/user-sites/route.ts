import { promises as fs } from 'fs';
import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { getLanderCollection } from '../../../lib/mongo';
import { type GeneratedSiteMeta } from '../../../lib/site-admin';
import { type SiteAdminUserRecord } from '../../../lib/site-admin-users';
import { getUserCookieName, parseUserSessionValue } from '../../../lib/user-session';
import { type LanderUserRecord } from '../../../lib/user-auth';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');

interface UserSiteSummary {
  id: string;
  name: string;
  createdAt: string;
  previewUrl: string;
  adminUrl: string;
}

async function readSiteMeta(siteId: string) {
  const metaPath = path.join(GENERATED_ROOT, siteId, 'meta.json');
  const raw = await fs.readFile(metaPath, 'utf8');
  return JSON.parse(raw) as GeneratedSiteMeta;
}

function buildSiteName(meta: GeneratedSiteMeta) {
  const brief = meta.brief && typeof meta.brief === 'object' ? (meta.brief as Record<string, unknown>) : null;
  const businessName = typeof brief?.businessName === 'string' ? brief.businessName.trim() : '';
  return businessName || `Site ${meta.id.slice(0, 8)}`;
}

export async function GET(req: NextRequest) {
  const cookieHeader = req.headers.get('cookie') || '';
  const cookies = Object.fromEntries(
    cookieHeader.split(';').map((cookie) => {
      const [key, ...value] = cookie.trim().split('=');
      return [key, value.join('=')];
    })
  );

  const userSession = parseUserSessionValue(cookies[getUserCookieName()]);
  if (!userSession) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const collection = await getLanderCollection<LanderUserRecord | SiteAdminUserRecord>();
  const user = await collection.findOne({ id: userSession.userId, isActive: true } as Partial<LanderUserRecord>);
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const siteAdminRecords = (await collection
    .find({
      email: userSession.email,
      isActive: true,
      siteId: { $exists: true, $nin: ['', 'default'] },
      role: { $in: ['admin', 'editor', 'support'] },
    } as any)
    .toArray()) as SiteAdminUserRecord[];

  const siteIds = new Set<string>();

  for (const siteId of (user as LanderUserRecord).generatedSiteIds || []) {
    if (siteId) {
      siteIds.add(siteId);
    }
  }

  for (const record of siteAdminRecords) {
    if (record.siteId) {
      siteIds.add(record.siteId);
    }
  }

  const sites = await Promise.all(
    Array.from(siteIds).map(async (siteId) => {
      try {
        const meta = await readSiteMeta(siteId);
        const ownedByUser = meta.owner?.userId === userSession.userId || meta.owner?.email === userSession.email;
        const isSiteAdmin = siteAdminRecords.some((record) => record.siteId === siteId);

        if (!ownedByUser && !isSiteAdmin) {
          return null;
        }

        return {
          id: siteId,
          name: buildSiteName(meta),
          createdAt: meta.createdAt,
          previewUrl: `/site/${siteId}`,
          adminUrl: `/site/${siteId}/admin`,
        } satisfies UserSiteSummary;
      } catch {
        return null;
      }
    })
  );

  const filtered = sites.filter((site): site is NonNullable<(typeof sites)[number]> => site !== null);
  filtered.sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  return NextResponse.json({ ok: true, sites: filtered });
}