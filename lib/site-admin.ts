import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';

export interface SiteAdminConfig {
  passwordHash?: string;
}

export type SiteAdminRole = 'admin' | 'editor' | 'support';

export interface SiteAdminSessionPayload {
  kind: 'legacy' | 'user';
  role: SiteAdminRole;
  userId?: string;
}

export interface GeneratedSiteSectionDebug {
  enabled: boolean;
  reason: string;
}

export interface GeneratedSiteInspirationReference {
  title: string;
  url: string;
  source: string;
}

export interface GeneratedSiteResearchReference extends GeneratedSiteInspirationReference {
  query?: string;
  domain?: string;
  snippet?: string;
  description?: string;
  headings?: string[];
  ctas?: string[];
  sectionHints?: string[];
  visualSignals?: string[];
}

export interface GeneratedSiteDesignBlueprint {
  section: string;
  objective: string;
  layout: string;
  styling: string;
  mobile: string;
}

export interface GeneratedSiteDesignPlan {
  summary: string;
  visualDirection: string;
  layoutDirection: string;
  hybridStrategy: string;
  sectionOrder?: string[];
  sectionBlueprints?: GeneratedSiteDesignBlueprint[];
}

export interface GeneratedSiteSectionDesignSelection {
  section: string;
  designId: string;
  name: string;
  sourceFile: string;
  industryFit: string[];
  aiPrompt: string;
}

export interface GeneratedSiteDebug {
  businessMode?: string;
  industry?: string;
  designDirection?: string;
  inspirationReferences?: GeneratedSiteInspirationReference[];
  researchReferences?: GeneratedSiteResearchReference[];
  designPlan?: GeneratedSiteDesignPlan;
  selectedSectionDesigns?: GeneratedSiteSectionDesignSelection[];
  generationStages?: {
    research: boolean;
    designPlan: boolean;
    sectionGeneration: boolean;
    validation: boolean;
  };
  requestedSections?: string[];
  sectionOrder?: string[];
  optionalSections?: {
    stats: GeneratedSiteSectionDebug;
    logos: GeneratedSiteSectionDebug;
    testimonials: GeneratedSiteSectionDebug;
    pricing: GeneratedSiteSectionDebug;
    faq: GeneratedSiteSectionDebug;
  };
}

export interface GeneratedSiteOutput {
  kind?: 'legacy-single-file' | 'react-vite-blocks';
  framework?: 'next-runtime' | 'react-vite';
  appEntry?: string;
  blocksEntry?: string;
  pageEntry?: string;
  sectionsDir?: string;
}

export interface GeneratedSiteMeta {
  id: string;
  createdAt: string;
  prompt?: string;
  brief?: unknown;
  output?: GeneratedSiteOutput;
  owner?: {
    userId: string;
    email: string;
    name?: string;
  };
  admin?: SiteAdminConfig;
  debug?: GeneratedSiteDebug;
}

function getAuthSecret() {
  return process.env.SITE_ADMIN_SESSION_SECRET || process.env.GEMINI_API_KEY || 'local-dev-site-admin-secret';
}

export function createAdminPassword(length = 14) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = randomBytes(length);
  let password = '';

  for (let i = 0; i < length; i += 1) {
    password += alphabet[bytes[i] % alphabet.length];
  }

  return password;
}

export function hashAdminPassword(siteId: string, password: string) {
  return createHash('sha256')
    .update(`${getAuthSecret()}:${siteId}:${password}`)
    .digest('hex');
}

export function verifyAdminPassword(siteId: string, password: string, passwordHash?: string) {
  if (!passwordHash) return true;
  return hashAdminPassword(siteId, password) === passwordHash;
}

export function getAdminCookieName(siteId: string) {
  return `site-admin-${siteId}`;
}

function signSessionPayload(encodedPayload: string) {
  return createHmac('sha256', getAuthSecret()).update(encodedPayload).digest('base64url');
}

export function createAdminSessionValue(siteId: string, session: SiteAdminSessionPayload) {
  const encodedPayload = Buffer.from(JSON.stringify({ siteId, ...session }), 'utf8').toString('base64url');
  const signature = signSessionPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function parseAdminSessionValue(siteId: string, cookieValue?: string) {
  if (!cookieValue) return null;

  const [encodedPayload, signature] = cookieValue.split('.');
  if (!encodedPayload || !signature) return null;

  const expectedSignature = signSessionPayload(encodedPayload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (signatureBuffer.length !== expectedBuffer.length) return null;
  if (!timingSafeEqual(signatureBuffer, expectedBuffer)) return null;

  try {
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as
      | (SiteAdminSessionPayload & { siteId: string })
      | null;

    if (!payload || payload.siteId !== siteId) return null;
    if (payload.kind !== 'legacy' && payload.kind !== 'user') return null;
    if (!['admin', 'editor', 'support'].includes(payload.role)) return null;

    return payload;
  } catch {
    return null;
  }
}

export function verifyAdminSession(siteId: string, _passwordHash: string | undefined, cookieValue?: string) {
  return Boolean(parseAdminSessionValue(siteId, cookieValue));
}
