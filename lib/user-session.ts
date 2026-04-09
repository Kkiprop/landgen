import { createHmac, randomBytes } from 'crypto';

export interface UserSessionPayload {
  kind: 'user';
  userId: string;
  email: string;
  password?: string; // Only present immediately after login/signup, not persisted long-term
}

function getUserAuthSecret() {
  return process.env.USER_SESSION_SECRET || process.env.GEMINI_API_KEY || 'local-dev-user-session-secret';
}

export function getUserCookieName() {
  return 'lander-user';
}

function signUserSessionPayload(encodedPayload: string) {
  return createHmac('sha256', getUserAuthSecret()).update(encodedPayload).digest('base64url');
}

export function createUserSessionValue(payload: UserSessionPayload) {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signUserSessionPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function parseUserSessionValue(cookieValue?: string): UserSessionPayload | null {
  if (!cookieValue) return null;
  const [encodedPayload, signature] = cookieValue.split('.');
  if (!encodedPayload || !signature) return null;
  const expectedSignature = signUserSessionPayload(encodedPayload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);
  if (signatureBuffer.length !== expectedBuffer.length) return null;
  if (!signatureBuffer.equals(expectedBuffer)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as UserSessionPayload;
    if (!payload || payload.kind !== 'user' || !payload.userId || !payload.email) return null;
    return payload;
  } catch {
    return null;
  }
}
