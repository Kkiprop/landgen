import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

const GENERATED_ROOT = path.join(process.cwd(), 'generated');

export type GeneratedSiteInquiryStatus = 'new' | 'read' | 'resolved';

export interface GeneratedSiteInquiry {
  id: string;
  siteId: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  location?: string;
  message: string;
  sourcePath?: string;
  status: GeneratedSiteInquiryStatus;
  createdAt: string;
  updatedAt: string;
  extraFields?: Record<string, string>;
}

interface CreateSiteInquiryInput {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  location?: string;
  message: string;
  sourcePath?: string;
  extraFields?: Record<string, string>;
}

function getInquiryFilePath(siteId: string) {
  return path.join(GENERATED_ROOT, siteId, 'inquiry.json');
}

export async function ensureSiteInquiryStore(siteId: string) {
  const siteDir = path.join(GENERATED_ROOT, siteId);
  const inquiryPath = getInquiryFilePath(siteId);

  await fs.mkdir(siteDir, { recursive: true });

  try {
    await fs.access(inquiryPath);
  } catch {
    await fs.writeFile(inquiryPath, '[]\n', 'utf8');
  }

  return inquiryPath;
}

function normalizeOptionalString(value: unknown) {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function readSiteInquiries(siteId: string) {
  const inquiryPath = await ensureSiteInquiryStore(siteId);

  try {
    const raw = await fs.readFile(inquiryPath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as GeneratedSiteInquiry[]) : [];
  } catch {
    return [] as GeneratedSiteInquiry[];
  }
}

async function writeSiteInquiries(siteId: string, inquiries: GeneratedSiteInquiry[]) {
  const inquiryPath = await ensureSiteInquiryStore(siteId);
  await fs.writeFile(inquiryPath, JSON.stringify(inquiries, null, 2), 'utf8');
}

export async function createSiteInquiry(siteId: string, input: CreateSiteInquiryInput) {
  const inquiries = await readSiteInquiries(siteId);
  const now = new Date().toISOString();

  const inquiry: GeneratedSiteInquiry = {
    id: randomUUID(),
    siteId,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: normalizeOptionalString(input.phone),
    company: normalizeOptionalString(input.company),
    location: normalizeOptionalString(input.location),
    message: input.message.trim(),
    sourcePath: normalizeOptionalString(input.sourcePath),
    status: 'new',
    createdAt: now,
    updatedAt: now,
    extraFields: input.extraFields,
  };

  inquiries.unshift(inquiry);
  await writeSiteInquiries(siteId, inquiries);

  return inquiry;
}

export async function updateSiteInquiryStatus(
  siteId: string,
  inquiryId: string,
  status: GeneratedSiteInquiryStatus
) {
  const inquiries = await readSiteInquiries(siteId);
  const index = inquiries.findIndex((item) => item.id === inquiryId);

  if (index === -1) {
    return null;
  }

  const updated: GeneratedSiteInquiry = {
    ...inquiries[index],
    status,
    updatedAt: new Date().toISOString(),
  };

  inquiries[index] = updated;
  await writeSiteInquiries(siteId, inquiries);

  return updated;
}