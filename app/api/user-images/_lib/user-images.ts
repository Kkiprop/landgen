import { NextRequest } from 'next/server';
import { parseUserSessionValue, getUserCookieName } from '../../../../lib/user-session';
import { getLanderCollection } from '../../../../lib/mongo';

export interface UserImageMeta {
  id: string;
  filename: string;
  mimetype?: string;
  url?: string;
  secureUrl?: string;
  path?: string;
  [key: string]: any;
}

interface UserRecord {
  id: string;
  images?: UserImageMeta[];
  [key: string]: any;
}

export async function getUserFromRequest(req: NextRequest): Promise<UserRecord | null> {
  const cookieHeader = req.headers.get('cookie') || '';
  const cookies = Object.fromEntries(cookieHeader.split(';').map((c) => {
    const [k, ...v] = c.trim().split('=');
    return [k, v.join('=')];
  }));
  const userSession = parseUserSessionValue(cookies[getUserCookieName()]);
  if (!userSession) return null;
  const collection = await getLanderCollection<UserRecord>();
  const user = await collection.findOne({ id: userSession.userId });
  return user;
}

export async function getUserImages(userId: string): Promise<UserImageMeta[]> {
  const collection = await getLanderCollection<UserRecord>();
  const user = await collection.findOne({ id: userId });
  return user?.images || [];
}
