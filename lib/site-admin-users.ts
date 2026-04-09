import { randomUUID } from 'crypto';
import { ObjectId } from 'mongodb';
import path from 'path';
import { getLanderCollection } from './mongo';
import {
  createAdminSessionValue,
  hashAdminPassword,
  parseAdminSessionValue,
  SiteAdminRole,
} from './site-admin';
import { getUserCookieName, parseUserSessionValue } from './user-session';

const SITE_ADMIN_ROLES: SiteAdminRole[] = ['admin', 'editor', 'support'];

export interface SiteAdminUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: SiteAdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  siteId: string;
}

export interface PublicSiteAdminUser {
  id: string;
  name: string;
  email: string;
  role: SiteAdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthenticatedSiteAdmin {
  id: string;
  name: string;
  email: string;
  role: SiteAdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  kind: 'legacy' | 'user';
}

interface CreateSiteAdminUserInput {
  name: string;
  email: string;
  password: string;
  role: SiteAdminRole;
  isActive?: boolean;
}

interface UpdateSiteAdminUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: SiteAdminRole;
  isActive?: boolean;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function assertRole(role: string): asserts role is SiteAdminRole {
  if (!SITE_ADMIN_ROLES.includes(role as SiteAdminRole)) {
    throw new Error('Invalid role selected.');
  }
}

function assertPassword(password: string) {
  if (password.trim().length < 8) {
    throw new Error('Password must be at least 8 characters.');
  }
}

function sanitizeUser(user: SiteAdminUserRecord): PublicSiteAdminUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export async function readSiteAdminUsers(siteId: string) {
  const collection = await getLanderCollection<SiteAdminUserRecord>();
  return await collection.find({ siteId }).toArray();
}

export async function listSiteAdminUsers(siteId: string) {
  const users = await readSiteAdminUsers(siteId);
  return users
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(sanitizeUser);
}

/* ================= CREATE ================= */

export async function createSiteAdminUser(
  siteId: string,
  input: CreateSiteAdminUserInput
) {
  assertRole(input.role);
  assertPassword(input.password);

  const collection = await getLanderCollection<SiteAdminUserRecord>();
  const email = normalizeEmail(input.email);

  if (!input.name.trim() || !email) {
    throw new Error('Name and email are required.');
  }

  const existing = await collection.findOne({ siteId, email });
  if (existing) {
    throw new Error('A user with that email already exists.');
  }

  const now = new Date().toISOString();

  const user: SiteAdminUserRecord = {
    id: randomUUID(),
    name: input.name.trim(),
    email,
    passwordHash: hashAdminPassword(siteId, input.password),
    role: input.role,
    isActive: input.isActive ?? true,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
    siteId,
  };

  await collection.insertOne(user);
  return sanitizeUser(user);
}

/* ================= UPDATE ================= */

export async function updateSiteAdminUser(
  siteId: string,
  userId: string,
  input: UpdateSiteAdminUserInput
) {
  const collection = await getLanderCollection<SiteAdminUserRecord>();
  const current = await collection.findOne({ siteId, id: userId });

  if (!current) return null;

  const nextRole = input.role ?? current.role;
  const nextIsActive =
    typeof input.isActive === 'boolean' ? input.isActive : current.isActive;

  assertRole(nextRole);
  if (input.password) assertPassword(input.password);

  if (
    current.role === 'admin' &&
    current.isActive &&
    (nextRole !== 'admin' || !nextIsActive)
  ) {
    const count = await collection.countDocuments({
      siteId,
      role: 'admin',
      isActive: true,
    });

    if (count <= 1) {
      throw new Error(
        'At least one active administrator account must remain.'
      );
    }
  }

  if (input.email) {
    const normalized = normalizeEmail(input.email);

    const exists = await collection.findOne({
      siteId,
      email: normalized,
      id: { $ne: userId },
    });

    if (exists) {
      throw new Error('A user with that email already exists.');
    }

    current.email = normalized;
  }

  if (input.name !== undefined) current.name = input.name.trim();

  current.role = nextRole;
  current.isActive = nextIsActive;

  if (input.password) {
    current.passwordHash = hashAdminPassword(siteId, input.password);
  }

  current.updatedAt = new Date().toISOString();

  await collection.replaceOne({ siteId, id: userId }, current);

  return sanitizeUser(current);
}

export async function resetSiteAdminUserPassword(
  siteId: string,
  userId: string,
  password: string
) {
  assertPassword(password);

  const collection = await getLanderCollection<SiteAdminUserRecord>();
  const current = await collection.findOne({ siteId, id: userId });

  if (!current) return null;

  current.passwordHash = hashAdminPassword(siteId, password);
  current.updatedAt = new Date().toISOString();

  await collection.replaceOne({ siteId, id: userId }, current);

  return sanitizeUser(current);
}

/* ================= DELETE ================= */

export async function deleteSiteAdminUser(
  siteId: string,
  userId: string
) {
  const collection = await getLanderCollection<SiteAdminUserRecord>();

  const target = await collection.findOne({ siteId, id: userId });
  if (!target) return false;

  if (target.role === 'admin' && target.isActive) {
    const count = await collection.countDocuments({
      siteId,
      role: 'admin',
      isActive: true,
    });

    if (count <= 1) {
      throw new Error(
        'At least one active administrator account must remain.'
      );
    }
  }

  await collection.deleteOne({ siteId, id: userId });
  return true;
}

/* ================= AUTH ================= */

export async function authenticateSiteAdminUser(
  siteId: string,
  email: string,
  password: string
) {
  const collection = await getLanderCollection<SiteAdminUserRecord>();

  const user = await collection.findOne({
    siteId,
    email: normalizeEmail(email),
  });

  if (!user || !user.isActive) return null;

  if (user.passwordHash !== hashAdminPassword(siteId, password)) {
    return null;
  }

  user.lastLoginAt = new Date().toISOString();
  user.updatedAt = user.lastLoginAt;

  await collection.replaceOne({ siteId, id: user.id }, user);

  return {
    user: sanitizeUser(user),
    sessionValue: createAdminSessionValue(siteId, {
      kind: 'user',
      userId: user.id,
      role: user.role,
    }),
  };
}

export async function getAuthenticatedSiteAdmin(
  siteId: string,
  cookieValue?: string
): Promise<AuthenticatedSiteAdmin | null> {
  if (!cookieValue) return null;

  const session = parseAdminSessionValue(siteId, cookieValue);
  if (!session) return null;

  if (session.kind === 'legacy') {
    return {
      id: 'legacy',
      name: 'Site owner',
      email: '',
      role: 'admin',
      isActive: true,
      lastLoginAt: null,
      kind: 'legacy',
    };
  }

  const collection = await getLanderCollection<SiteAdminUserRecord>();

  const user = await collection.findOne({
    siteId,
    id: session.userId,
  });

  if (!user || !user.isActive || user.role !== session.role) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    kind: 'user',
  };
}

export async function getAuthenticatedSiteAdminFromCookies(
  siteId: string,
  adminCookieValue?: string,
  userCookieValue?: string
): Promise<AuthenticatedSiteAdmin | null> {
  const directAdmin = await getAuthenticatedSiteAdmin(siteId, adminCookieValue);
  if (directAdmin) {
    return directAdmin;
  }

  const userSession = parseUserSessionValue(userCookieValue);
  if (!userSession) {
    return null;
  }

  const collection = await getLanderCollection<SiteAdminUserRecord>();
  const user = await collection.findOne({
    siteId,
    email: normalizeEmail(userSession.email),
    isActive: true,
  });

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    kind: 'user',
  };
}

export function getMainUserCookieValueFromCookieHeader(cookieHeader?: string) {
  if (!cookieHeader) return undefined;

  const cookies = Object.fromEntries(
    cookieHeader.split(';').map((cookie) => {
      const [key, ...value] = cookie.trim().split('=');
      return [key, value.join('=')];
    })
  );

  return cookies[getUserCookieName()];
}

/* ================= LEGACY ================= */

export function createLegacyAdminSession(siteId: string) {
  return createAdminSessionValue(siteId, {
    kind: 'legacy',
    role: 'admin',
  });
}