import { createHash } from 'crypto';
import { getLanderCollection } from './mongo';
import { hashAdminPassword } from './site-admin';

export interface LanderUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  role?: string;
  images?: unknown[];
  generatedSiteIds?: string[];
}

function getUserAuthSecret() {
  return process.env.USER_AUTH_SECRET || process.env.USER_SESSION_SECRET || process.env.GEMINI_API_KEY || 'local-dev-user-auth-secret';
}

export function normalizeUserEmail(email: string) {
  return email.trim().toLowerCase();
}

export function hashUserPassword(email: string, password: string) {
  return createHash('sha256')
    .update(`${getUserAuthSecret()}:${normalizeUserEmail(email)}:${password}`)
    .digest('hex');
}

export function verifyUserPassword(user: Pick<LanderUserRecord, 'email' | 'passwordHash'>, password: string) {
  const normalizedEmail = normalizeUserEmail(user.email);
  const modernHash = hashUserPassword(normalizedEmail, password);
  const legacyHash = hashAdminPassword('default', password);
  return user.passwordHash === modernHash || user.passwordHash === legacyHash;
}

export async function getUserById(userId: string) {
  const collection = await getLanderCollection<LanderUserRecord>();
  return collection.findOne({ id: userId, isActive: true });
}

export async function addGeneratedSiteToUser(userId: string, siteId: string) {
  const collection = await getLanderCollection<LanderUserRecord>();
  await collection.updateOne(
    { id: userId },
    {
      $addToSet: { generatedSiteIds: siteId },
      $set: { updatedAt: new Date().toISOString() },
    }
  );
}