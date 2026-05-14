type SessionUserImage = {
  id?: string;
  filename?: string;
  name?: string;
  alt?: string;
  url?: string;
  secureUrl?: string;
  path?: string;
  [key: string]: any;
};

type ResolvedSessionUserImage = SessionUserImage & {
  key: string;
  resolvedUrl: string;
  searchText: string;
};

function resolveSessionUserImageUrl(image: SessionUserImage) {
  if (typeof image.id === 'string' && image.id.trim()) {
    return `/api/user-images/${image.id.trim()}`;
  }

  return [image.url, image.secureUrl, image.path]
    .find((value) => typeof value === 'string' && value.trim())
    ?.toString()
    .trim() || '';
}

function normalizeSessionUserImages(userImages: SessionUserImage[]) {
  return userImages
    .map((image, index) => {
      const resolvedUrl = resolveSessionUserImageUrl(image);
      if (!resolvedUrl) return null;

      const searchText = [image.name, image.alt, image.filename]
        .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
        .join(' ')
        .toLowerCase();

      return {
        ...image,
        key: image.id || image.filename || `${resolvedUrl}-${index}`,
        resolvedUrl,
        searchText,
      } satisfies ResolvedSessionUserImage;
    })
    .filter((image): image is ResolvedSessionUserImage => Boolean(image));
}

function matchesSessionImageKeywords(image: ResolvedSessionUserImage, keywords: string[]) {
  return keywords.some((keyword) => image.searchText.includes(keyword));
}

function shouldApplySessionImage(existingUrl?: string) {
  if (typeof existingUrl !== 'string' || existingUrl.trim().length === 0) {
    return true;
  }

  return !existingUrl.trim().startsWith('/api/user-images/');
}

function findBestSessionImage(
  images: ResolvedSessionUserImage[],
  usedKeys: Set<string>,
  keywords: string[],
  allowFallback = true
) {
  const available = images.filter((image) => !usedKeys.has(image.key));
  const matched = available.find((image) => matchesSessionImageKeywords(image, keywords));

  if (matched) {
    usedKeys.add(matched.key);
    return matched;
  }

  if (!allowFallback || available.length === 0) return null;

  usedKeys.add(available[0].key);
  return available[0];
}

function reserveMatchingSessionImages(
  images: ResolvedSessionUserImage[],
  usedKeys: Set<string>,
  keywords: string[],
  count: number
) {
  const matched = images
    .filter((image) => !usedKeys.has(image.key) && matchesSessionImageKeywords(image, keywords))
    .slice(0, count);

  for (const image of matched) {
    usedKeys.add(image.key);
  }

  return matched;
}

function reserveFallbackSessionImages(
  images: ResolvedSessionUserImage[],
  usedKeys: Set<string>,
  count: number,
  avoidKeywords: string[] = []
) {
  if (count <= 0) return [] as ResolvedSessionUserImage[];

  const available = images.filter((image) => !usedKeys.has(image.key));
  const preferred = available.filter((image) => !matchesSessionImageKeywords(image, avoidKeywords)).slice(0, count);

  for (const image of preferred) {
    usedKeys.add(image.key);
  }

  return preferred;
}

function findManySessionImages(
  images: ResolvedSessionUserImage[],
  usedKeys: Set<string>,
  keywords: string[],
  count: number,
  avoidFallbackKeywords: string[] = []
) {
  const chosen = reserveMatchingSessionImages(images, usedKeys, keywords, count);

  if (chosen.length >= count) return chosen;

  const fallbacks = reserveFallbackSessionImages(
    images,
    usedKeys,
    count - chosen.length,
    avoidFallbackKeywords
  );

  return [...chosen, ...fallbacks];
}

function injectUserImages(content: AdminLandingPageContent, userImages: SessionUserImage[]): AdminLandingPageContent {
  if (!Array.isArray(userImages) || userImages.length === 0) {
    return content;
  }

  const normalized = normalizeSessionUserImages(userImages);
  if (normalized.length === 0) {
    return content;
  }

  const usedKeys = new Set<string>();
  const logoImage = findBestSessionImage(normalized, usedKeys, ['logo', 'brand', 'mark'], false);
  const heroImage = findBestSessionImage(normalized, usedKeys, ['hero', 'banner', 'cover', 'landing'], true);
  const aboutImage = findBestSessionImage(normalized, usedKeys, ['about', 'office', 'workspace', 'storefront', 'interior'], true);
  const teamImages = findManySessionImages(
    normalized,
    usedKeys,
    ['team', 'staff', 'portrait', 'headshot', 'founder'],
    content.team.members.length,
    ['project', 'portfolio', 'work', 'case', 'gallery']
  );
  const portfolioImages = findManySessionImages(
    normalized,
    usedKeys,
    ['project', 'portfolio', 'work', 'case', 'gallery'],
    content.portfolio.items.length,
    ['team', 'staff', 'portrait', 'headshot', 'founder']
  );

  return {
    ...content,
    nav: {
      ...content.nav,
      logoImageUrl: shouldApplySessionImage(content.nav.logoImageUrl)
        ? logoImage?.resolvedUrl || content.nav.logoImageUrl || ''
        : content.nav.logoImageUrl,
    },
    hero: {
      ...content.hero,
      backgroundImageUrl: shouldApplySessionImage(content.hero.backgroundImageUrl)
        ? heroImage?.resolvedUrl || content.hero.backgroundImageUrl || ''
        : content.hero.backgroundImageUrl,
    },
    about: {
      ...content.about,
      imageUrl: shouldApplySessionImage(content.about.imageUrl)
        ? aboutImage?.resolvedUrl || content.about.imageUrl || ''
        : content.about.imageUrl,
    },
    team: {
      ...content.team,
      members: content.team.members.map((member, index) => ({
        ...member,
        imageUrl: shouldApplySessionImage(member.imageUrl)
          ? teamImages[index]?.resolvedUrl || member.imageUrl || ''
          : member.imageUrl,
      })),
    },
    portfolio: {
      ...content.portfolio,
      items: content.portfolio.items.map((item, index) => ({
        ...item,
        imageUrl: shouldApplySessionImage(item.imageUrl)
          ? portfolioImages[index]?.resolvedUrl || item.imageUrl || ''
          : item.imageUrl,
      })),
    },
    footer: {
      ...content.footer,
      logoImageUrl: shouldApplySessionImage(content.footer.logoImageUrl)
        ? logoImage?.resolvedUrl || content.footer.logoImageUrl || ''
        : content.footer.logoImageUrl,
    },
  };
}
// Helper to get user images from DB (fix ReferenceError)
import { getLanderCollection } from '../../../lib/mongo';

async function getUserImagesFromSession(req: NextRequest) {
  const cookieHeader = req.headers.get('cookie') || '';
  const cookies = Object.fromEntries(cookieHeader.split(';').map(c => {
    const [k, ...v] = c.trim().split('=');
    return [k, v.join('=')];
  }));
  const userSession = parseUserSessionValue(cookies[getUserCookieName()]);
  if (!userSession) return [] as SessionUserImage[];
  const collection = await getLanderCollection<{ id: string; images?: SessionUserImage[] }>();
  const user = await collection.findOne({ id: userSession.userId });
  return user?.images || [];
}
import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';
import {
  AdminLandingPageContent,
  createAdminContent,
  LandingPageContent,
  mergeLandingPageContent,
  serializeAdminContent,
} from '../../../lib/content';
import {
  normalizeBriefSections,
  normalizeGenerationBrief,
  type GenerationBrief,
  type RequestedGenerationSection,
} from '../../../lib/generation-brief';
import {
  GeneratedSiteDesignPlan,
  GeneratedSiteInspirationReference,
  GeneratedSiteResearchReference,
  GeneratedSiteMeta,
  GeneratedSiteSectionDesignSelection,
  hashAdminPassword,
} from '../../../lib/site-admin';
import { ensureSiteInquiryStore } from '../../../lib/site-inquiries';
import { REACT_VITE_OUTPUT_KIND, syncReactViteGeneratedSite, type GeneratedReactViteArtifacts, type GeneratedSectionArtifact } from '../../../lib/generated-site';

import { parseUserSessionValue, getUserCookieName } from '../../../lib/user-session';
import { addGeneratedSiteToUser, getUserById } from '../../../lib/user-auth';
// Directory where generated sites live. Each site gets its own folder.
const GENERATED_ROOT = path.join(process.cwd(), 'generated');

async function ensureDir(dir: string) {
  await fs.mkdir(dir, { recursive: true });
}

interface OptionalSectionPlan {
  mode: BusinessMode;
  stats: boolean;
  logos: boolean;
  testimonials: boolean;
  pricing: boolean;
  faq: boolean;
  reasons: Record<'stats' | 'logos' | 'testimonials' | 'pricing' | 'faq', string>;
}

type BusinessMode = 'saas' | 'service-business' | 'local-business' | 'enterprise-b2b' | 'general';
type SectionKey =
  | 'nav'
  | 'hero'
  | 'about'
  | 'services'
  | 'howItWorks'
  | 'team'
  | 'stats'
  | 'logos'
  | 'testimonials'
  | 'portfolio'
  | 'pricing'
  | 'faq'
  | 'primaryCta'
  | 'contactForm'
  | 'contactInfo'
  | 'footer';
type IndustryKey =
  | 'security'
  | 'moving'
  | 'solar'
  | 'dental'
  | 'legal'
  | 'real-estate'
  | 'agency'
  | 'finance'
  | 'healthcare'
  | 'restaurant'
  | 'fitness'
  | 'education'
  | 'ecommerce'
  | 'general';

interface IndustryProfile {
  key: IndustryKey;
  label: string;
  searchTerms: string[];
  designDirection: string;
  uxPriorities: string[];
  clutterGuardrails: string[];
}

interface SearchResultCandidate {
  title: string;
  url: string;
  snippet: string;
  query: string;
  source: string;
}

interface SectionRequestPlan {
  requested: Record<SectionKey, boolean>;
  labels: Record<SectionKey, string>;
  requiredKeys: SectionKey[];
  requiredLabels: string[];
}

interface SectionDesignIdea {
  id: string;
  name: string;
  industryFit: string[];
  aiPrompt: string;
  sourceFile: string;
}

type DesignSelectableSection = RequestedGenerationSection | 'footer';

const SECTION_DESIGN_FILE_MAP: Partial<Record<DesignSelectableSection, string>> = {
  hero: 'hero.json',
  about: 'about.json',
  services: 'services.json',
  howItWorks: 'how_we_work.json',
  team: 'team.json',
  stats: 'stats.json',
  testimonials: 'testimonial.json',
  pricing: 'pricing.json',
  primaryCta: 'CTA.json',
  footer: 'footer.json',
};

function normalizeIndustryFitTags(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
  }

  if (typeof value !== 'string') {
    return [] as string[];
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseSectionDesignIdeas(raw: unknown, sourceFile: string) {
  const entries = Array.isArray(raw)
    ? raw
    : raw && typeof raw === 'object'
      ? Object.values(raw).find((value) => Array.isArray(value))
      : null;

  if (!Array.isArray(entries)) {
    return [] as SectionDesignIdea[];
  }

  return entries
    .map((entry) => {
      if (!entry || typeof entry !== 'object') {
        return null;
      }

      const record = entry as Record<string, unknown>;
      const name = typeof record.name === 'string' ? record.name.trim() : '';
      const aiPrompt = typeof record.ai_prompt === 'string' ? record.ai_prompt.trim() : '';

      if (!name || !aiPrompt) {
        return null;
      }

      return {
        id: String(record.id ?? name).trim(),
        name,
        industryFit: normalizeIndustryFitTags(record.industry_fit),
        aiPrompt,
        sourceFile,
      } satisfies SectionDesignIdea;
    })
    .filter((entry): entry is SectionDesignIdea => Boolean(entry));
}

async function loadSectionDesignIdeas(section: DesignSelectableSection) {
  const fileName = SECTION_DESIGN_FILE_MAP[section];
  if (!fileName) {
    return [] as SectionDesignIdea[];
  }

  try {
    const filePath = path.join(process.cwd(), 'designs', fileName);
    const raw = JSON.parse(await fs.readFile(filePath, 'utf8'));
    return parseSectionDesignIdeas(raw, fileName);
  } catch (error) {
    console.error('Unable to load section designs', { section, fileName, error });
    return [] as SectionDesignIdea[];
  }
}

function scoreSectionDesignIdea(
  idea: SectionDesignIdea,
  profile: IndustryProfile,
  brief: GenerationBrief | null,
  userPrompt: string
) {
  const haystack = [
    userPrompt,
    profile.label,
    profile.key,
    brief?.websiteType || '',
    brief?.businessPurpose || '',
    brief?.targetAudience || '',
    brief?.visualStyle || '',
    brief?.additionalNotes || '',
  ]
    .join(' ')
    .toLowerCase();

  return idea.industryFit.reduce((score, tag) => {
    const normalizedTag = tag.trim().toLowerCase();
    return normalizedTag && haystack.includes(normalizedTag) ? score + 1 : score;
  }, 0);
}

function pickDeterministicIndex(seed: string, length: number) {
  if (length <= 1) {
    return 0;
  }

  const hash = createHash('sha256').update(seed).digest('hex');
  return Number.parseInt(hash.slice(0, 8), 16) % length;
}

function formatSelectedSectionDesigns(
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[],
  targetSection?: DesignSelectableSection
) {
  const relevant = targetSection
    ? selectedSectionDesigns.filter((item) => item.section === targetSection)
    : selectedSectionDesigns;

  if (relevant.length === 0) {
    return 'No section design references were selected.';
  }

  return relevant
    .map(
      (item) =>
        `- ${item.section}: #${item.designId} ${item.name} (${item.sourceFile})${item.industryFit.length ? ` | industry fit: ${item.industryFit.join(', ')}` : ''}\n  Direction: ${item.aiPrompt}`
    )
    .join('\n');
}

async function selectSectionDesigns(
  siteId: string,
  userPrompt: string,
  profile: IndustryProfile,
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[]
) {
  const sections = new Set<DesignSelectableSection>([
    ...(requestedSections.length > 0 ? requestedSections : COMPONENT_SECTION_ORDER),
    'footer',
  ]);
  const selectedDesigns: GeneratedSiteSectionDesignSelection[] = [];

  for (const section of sections) {
    const ideas = await loadSectionDesignIdeas(section);
    if (ideas.length === 0) {
      continue;
    }

    const scoredIdeas = ideas.map((idea) => ({
      idea,
      score: scoreSectionDesignIdea(idea, profile, brief, userPrompt),
    }));
    const maxScore = Math.max(...scoredIdeas.map((item) => item.score));
    const candidates = scoredIdeas
      .filter((item) => item.score === maxScore)
      .map((item) => item.idea);
    const chosen = candidates[pickDeterministicIndex(`${siteId}:${section}:${userPrompt}`, candidates.length)];

    selectedDesigns.push({
      section,
      designId: chosen.id,
      name: chosen.name,
      sourceFile: chosen.sourceFile,
      industryFit: chosen.industryFit,
      aiPrompt: chosen.aiPrompt,
    });
  }

  return selectedDesigns;
}

function includesAny(text: string, terms: string[]) {
  return terms.some((term) => {
    const normalized = term.trim().toLowerCase();
    if (!normalized) return false;

    const escaped = normalized.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = /^[a-z0-9]+$/.test(normalized)
      ? `(^|[^a-z0-9])${escaped}($|[^a-z0-9])`
      : `(^|[^a-z0-9])${escaped.replace(/\\ /g, '\\s+').replace(/\\-/g, '[-\\s]?')}($|[^a-z0-9])`;

    return new RegExp(pattern, 'i').test(text);
  });
}

function detectRequestedSections(userPrompt: string): SectionRequestPlan {
  const text = userPrompt.toLowerCase();
  const requested: Record<SectionKey, boolean> = {
    nav: includesAny(text, ['navbar', 'navigation', 'nav bar', 'header']),
    hero: includesAny(text, ['hero', 'hero section']),
    about: includesAny(text, ['about us', 'about section', 'about']),
    services: includesAny(text, ['our services', 'services', 'service section']),
    howItWorks: includesAny(text, ['how we work', 'how it works', 'our process', 'process section']),
    team: includesAny(text, ['our team', 'team section', 'team']),
    stats: includesAny(text, ['stats', 'statistics', 'metrics', 'results section']),
    logos: includesAny(text, ['logo strip', 'logos', 'trusted by', 'partners', 'partner logos']),
    testimonials: includesAny(text, ['testimonials', 'testimonial', 'reviews', 'review section']),
    portfolio: includesAny(text, ['portfolio', 'gallery', 'projects', 'case studies', 'recent work']),
    pricing: includesAny(text, ['pricing', 'prices', 'plans', 'packages', 'rates', 'estimate', 'estimates']),
    faq: includesAny(text, ['faq', 'frequently asked']),
    primaryCta: includesAny(text, ['cta', 'call to action']),
    contactForm: includesAny(text, ['contact us', 'contact section', 'send us a message', 'contact form', 'message us']),
    contactInfo: includesAny(text, ['contact us', 'contact section', 'contact details', 'phone', 'email', 'address']),
    footer: includesAny(text, ['footer']),
  };

  const labels: Record<SectionKey, string> = {
    nav: 'Responsive navbar',
    hero: 'Hero section',
    about: 'About us',
    services: 'Services',
    howItWorks: 'How we work',
    team: 'Team',
    stats: 'Stats',
    logos: 'Logo strip',
    testimonials: 'Testimonials',
    portfolio: 'Portfolio',
    pricing: 'Pricing',
    faq: 'FAQ',
    primaryCta: 'CTA section',
    contactForm: 'Contact form / message section',
    contactInfo: 'Contact details section',
    footer: 'Footer',
  };

  const requiredKeys = (Object.keys(requested) as SectionKey[]).filter((key) => requested[key]);

  return {
    requested,
    labels,
    requiredKeys,
    requiredLabels: requiredKeys.map((key) => labels[key]),
  };
}

function buildExplicitSectionRequirements(userPrompt: string) {
  const plan = detectRequestedSections(userPrompt);

  if (plan.requiredKeys.length === 0) {
    return `
Explicit section requirements:
- No explicit section checklist was detected in the prompt, so you may use judgment.
- Still prefer a complete landing page with a strong narrative and clear conversion flow.
`;
  }

  return `
Explicit section requirements:
- The prompt explicitly requests these sections: ${plan.requiredLabels.join(', ')}.
- Every explicitly requested section MUST be present in the generated result.
- Do NOT omit an explicitly requested section just to keep the page shorter.
- If a requested section has sparse details, render a concise version instead of leaving it empty.
- Do NOT replace a requested section with a different section.
`;
}

function detectBusinessMode(userPrompt: string): BusinessMode {
  const text = userPrompt.toLowerCase();

  const hasEnterpriseSignals = includesAny(text, [
    'enterprise',
    'b2b',
    'compliance',
    'security',
    'procurement',
    'platform',
    'integration',
    'implementation',
    'migration',
    'multi-team',
    'organization',
  ]);

  const hasSaasSignals = includesAny(text, [
    'saas',
    'software',
    'app',
    'platform',
    'dashboard',
    'subscription',
    'api',
    'trial',
    'product-led',
    'workspace',
  ]);

  const hasLocalSignals = includesAny(text, [
    'local business',
    'near me',
    'city',
    'clinic',
    'dentist',
    'restaurant',
    'salon',
    'gym',
    'contractor',
    'plumber',
    'electrician',
    'roofing',
    'landscaping',
    'home service',
    'book appointment',
    'call now',
  ]);

  const hasServiceSignals = includesAny(text, [
    'agency',
    'consulting',
    'consultant',
    'studio',
    'firm',
    'service',
    'coaching',
    'marketing',
    'law',
    'finance',
    'design',
    'fractional',
  ]);

  if (hasEnterpriseSignals) return 'enterprise-b2b';
  if (hasSaasSignals) return 'saas';
  if (hasLocalSignals) return 'local-business';
  if (hasServiceSignals) return 'service-business';
  return 'general';
}

function modeLabel(mode: BusinessMode) {
  switch (mode) {
    case 'saas':
      return 'SaaS / product-led';
    case 'service-business':
      return 'Service business';
    case 'local-business':
      return 'Local business';
    case 'enterprise-b2b':
      return 'Enterprise B2B';
    default:
      return 'General';
  }
}

function detectIndustryProfile(userPrompt: string): IndustryProfile {
  const text = userPrompt.toLowerCase();

  if (includesAny(text, ['security platform', 'security saas', 'dispatch system', 'dispatch platform', 'control room', 'security personnel', 'guards', 'guard app', 'incident reporting', 'patrol', 'white-label security', 'white label security'])) {
    return {
      key: 'security',
      label: 'Security operations platform',
      searchTerms: ['security operations platform', 'dispatch software', 'control room dashboard'],
      designDirection: 'Mission-critical product design with command-center framing, darker surfaces when requested, clear operational hierarchy, strong trust cues, and a premium control-room aesthetic.',
      uxPriorities: ['make the platform feel operationally credible', 'show the relationship between field activity and control-room oversight', 'support demo or trial conversion without weakening authority'],
      clutterGuardrails: ['avoid generic startup gradients unless the brief asks for them', 'favor sharper product storytelling over decorative marketing filler', 'keep proof and security cues concrete'],
    };
  }

  if (includesAny(text, ['moving company', 'moving service', 'movers', 'relocation', 'packing', 'long-distance move', 'long distance move'])) {
    return {
      key: 'moving',
      label: 'Moving and relocation',
      searchTerms: ['moving company', 'relocation service', 'professional movers'],
      designDirection: 'Trust-first service design with clean logistics cues, reassuring proof, crisp package framing, and a strong quote-oriented conversion path.',
      uxPriorities: ['make quote request obvious', 'explain services and process clearly', 'reduce anxiety with proof and coverage details'],
      clutterGuardrails: ['avoid overly abstract visuals', 'keep the service flow concrete and easy to scan', 'prefer clear packages and reassurance over decorative complexity'],
    };
  }

  if (includesAny(text, ['solar', 'renewable', 'rooftop panels', 'clean energy', 'battery storage'])) {
    return {
      key: 'solar',
      label: 'Solar energy',
      searchTerms: ['solar energy', 'clean energy', 'renewable energy'],
      designDirection: 'Bright, optimistic, premium clean-energy presentation with environmental trust cues, sunlit gradients, and confident ROI framing.',
      uxPriorities: ['clarify savings and financing', 'show trust and accreditation', 'make quote or consultation CTAs obvious'],
      clutterGuardrails: ['avoid crowded feature grids', 'prefer one strong proof band over multiple weak sections', 'keep forms and CTAs direct'],
    };
  }

  if (includesAny(text, ['dentist', 'dental', 'orthodont', 'implant', 'cosmetic dentistry'])) {
    return {
      key: 'dental',
      label: 'Dental practice',
      searchTerms: ['dental clinic', 'dentist', 'dental practice'],
      designDirection: 'Calm, clinical, trustworthy healthcare design with generous whitespace, soft surfaces, and reassuring copy hierarchy.',
      uxPriorities: ['build trust quickly', 'highlight treatments and credentials', 'make booking frictionless'],
      clutterGuardrails: ['avoid too many treatment cards above the fold', 'use calm visual pacing', 'keep trust proof concise and credible'],
    };
  }

  if (includesAny(text, ['law firm', 'attorney', 'lawyer', 'legal', 'injury', 'litigation'])) {
    return {
      key: 'legal',
      label: 'Legal services',
      searchTerms: ['law firm', 'attorney', 'legal services'],
      designDirection: 'Authoritative, restrained, premium editorial layout with strong typography, dark accents, and disciplined trust framing.',
      uxPriorities: ['signal credibility immediately', 'show practice areas clearly', 'support consultation conversion'],
      clutterGuardrails: ['avoid playful styling', 'avoid excessive cards', 'prioritize proof and hierarchy over decoration'],
    };
  }

  if (includesAny(text, ['real estate', 'realtor', 'property', 'homes for sale', 'brokerage'])) {
    return {
      key: 'real-estate',
      label: 'Real estate',
      searchTerms: ['real estate', 'property marketing', 'brokerage'],
      designDirection: 'Elegant, aspirational property-marketing aesthetic with large imagery, refined typography, and premium listing presentation.',
      uxPriorities: ['spotlight featured properties', 'support contact and inquiry actions', 'balance aspiration with clarity'],
      clutterGuardrails: ['avoid stuffing too many listings into the homepage', 'prefer editorial composition', 'limit repeated cards'],
    };
  }

  if (includesAny(text, ['agency', 'studio', 'creative', 'branding', 'marketing agency'])) {
    return {
      key: 'agency',
      label: 'Agency or studio',
      searchTerms: ['creative agency', 'digital studio', 'branding agency'],
      designDirection: 'Confident, art-directed portfolio style with bold typography, strong pacing, and high contrast between showcase and copy.',
      uxPriorities: ['show differentiation fast', 'make work proof memorable', 'keep services and process concise'],
      clutterGuardrails: ['avoid generic template grids', 'prefer fewer stronger showcase moments', 'leave visible breathing room'],
    };
  }

  if (includesAny(text, ['finance', 'fintech', 'wealth', 'insurance', 'accounting', 'mortgage'])) {
    return {
      key: 'finance',
      label: 'Finance or fintech',
      searchTerms: ['fintech', 'financial services', 'finance'],
      designDirection: 'Crisp, data-confident, highly legible product and trust design with measured use of proof metrics and serious visual tone.',
      uxPriorities: ['build trust', 'clarify product or offer quickly', 'use metrics with discipline'],
      clutterGuardrails: ['avoid noisy dashboards everywhere', 'avoid too many charts', 'keep the story linear and credible'],
    };
  }

  if (includesAny(text, ['clinic', 'medical', 'healthcare', 'doctor', 'telehealth'])) {
    return {
      key: 'healthcare',
      label: 'Healthcare',
      searchTerms: ['healthcare', 'medical clinic', 'telehealth'],
      designDirection: 'Reassuring healthcare aesthetic with clear trust blocks, soft contrast, and practical CTAs for appointment or contact flow.',
      uxPriorities: ['reduce anxiety', 'build authority', 'make patient action simple'],
      clutterGuardrails: ['avoid visual overload', 'keep sections calm and accessible', 'minimize decorative distraction'],
    };
  }

  if (includesAny(text, ['restaurant', 'cafe', 'food', 'menu', 'dining', 'bistro'])) {
    return {
      key: 'restaurant',
      label: 'Restaurant or hospitality',
      searchTerms: ['restaurant', 'hospitality', 'food brand'],
      designDirection: 'Rich, appetite-driven hospitality design with strong hero imagery, tactile textures, and concise high-impact sections.',
      uxPriorities: ['make atmosphere tangible', 'surface menu or reservation action', 'use imagery intentionally'],
      clutterGuardrails: ['avoid too many menu blocks on the homepage', 'keep copy short', 'focus on atmosphere and action'],
    };
  }

  if (includesAny(text, ['fitness', 'gym', 'wellness', 'trainer', 'pilates'])) {
    return {
      key: 'fitness',
      label: 'Fitness or wellness',
      searchTerms: ['fitness', 'gym', 'wellness brand'],
      designDirection: 'Energetic but controlled design with bold headlines, strong contrast, and momentum without overcrowding.',
      uxPriorities: ['communicate transformation', 'highlight programs clearly', 'push membership or booking CTA'],
      clutterGuardrails: ['avoid too many program modules', 'use one dominant proof section', 'keep the rhythm punchy not chaotic'],
    };
  }

  if (includesAny(text, ['course', 'academy', 'school', 'education', 'training'])) {
    return {
      key: 'education',
      label: 'Education or training',
      searchTerms: ['education', 'course platform', 'training program'],
      designDirection: 'Structured, motivating, curriculum-forward design with clear learning outcomes and confident section hierarchy.',
      uxPriorities: ['show outcomes and syllabus value', 'build instructor credibility', 'guide enrollment'],
      clutterGuardrails: ['avoid curriculum overload on the homepage', 'summarize rather than dump details', 'maintain clear visual progression'],
    };
  }

  if (includesAny(text, ['ecommerce', 'shop', 'store', 'product page', 'fashion brand'])) {
    return {
      key: 'ecommerce',
      label: 'E-commerce brand',
      searchTerms: ['ecommerce', 'consumer brand', 'online store'],
      designDirection: 'Modern commerce storytelling with stronger product framing, premium merchandising, and clean conversion pathways.',
      uxPriorities: ['feature a hero product or category', 'show social proof without clutter', 'keep buying path obvious'],
      clutterGuardrails: ['avoid overcrowded product matrices', 'prioritize standout merchandising', 'simplify repetitive utility content'],
    };
  }

  return {
    key: 'general',
    label: 'General business',
    searchTerms: ['landing page', 'business website'],
    designDirection: 'Polished modern marketing layout with clear hierarchy, calm pacing, and a bias toward premium simplicity.',
    uxPriorities: ['communicate value quickly', 'show a focused proof path', 'maintain strong CTA clarity'],
    clutterGuardrails: ['prefer fewer stronger sections', 'reduce repetitive cards', 'protect whitespace and hierarchy'],
  };
}

function decodeHtmlEntities(text: string) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function stripHtml(text: string) {
  return decodeHtmlEntities(text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
}

async function fetchAwwwardsInspiration(profile: IndustryProfile): Promise<GeneratedSiteInspirationReference[]> {
  const queries = [profile.label, ...profile.searchTerms].slice(0, 3);
  const seen = new Set<string>();
  const results: GeneratedSiteInspirationReference[] = [];

  for (const query of queries) {
    try {
      const url = `https://www.awwwards.com/websites/search/?text=${encodeURIComponent(query)}`;
      const res = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0',
          Accept: 'text/html,application/xhtml+xml',
        },
        cache: 'no-store',
      });

      if (!res.ok) continue;

      const html = await res.text();
      const matches = html.matchAll(/<a[^>]+href="(https:\/\/www\.awwwards\.com\/sites\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi);

      for (const match of matches) {
        const href = match[1];
        const title = stripHtml(match[2]);

        if (!title || title.length < 3 || seen.has(href)) continue;
        if (/submit|login|sign up|cookies|faq/i.test(title)) continue;

        seen.add(href);
        results.push({
          title,
          url: href,
          source: 'Awwwards',
        });

        if (results.length >= 6) {
          return results;
        }
      }
    } catch (error) {
      console.error('Awwwards inspiration fetch failed for query', query, error);
    }
  }

  return results;
}

const RESEARCH_BLOCKED_HOSTS = [
  'awwwards.com',
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'youtube.com',
  'x.com',
  'twitter.com',
  'pinterest.com',
  'yelp.com',
  'tripadvisor.com',
  'wikipedia.org',
  'reddit.com',
  'clutch.co',
  'designrush.com',
  'behance.net',
  'dribbble.com',
];

function buildIndustrySearchQueries(profile: IndustryProfile, brief: GenerationBrief | null, userPrompt: string) {
  const businessContext = [brief?.businessPurpose, brief?.websiteType, profile.label]
    .filter((value): value is string => Boolean(value && value.trim()))
    .join(' ')
    .trim();

  const promptKeywords = userPrompt
    .split(/[^a-zA-Z0-9]+/)
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token.length > 3)
    .slice(0, 6)
    .join(' ');

  return Array.from(
    new Set(
      [
        `${profile.label} website examples`,
        `${profile.searchTerms[0] || profile.label} best websites`,
        `${businessContext} homepage`,
        `${businessContext} premium website`,
        promptKeywords ? `${profile.label} ${promptKeywords} website` : '',
      ]
        .map((query) => query.trim())
        .filter(Boolean)
    )
  ).slice(0, 4);
}

function decodeDuckDuckGoUrl(rawHref: string) {
  try {
    const href = decodeHtmlEntities(rawHref);
    const url = new URL(href, 'https://html.duckduckgo.com');

    if (url.hostname.includes('duckduckgo.com') && url.pathname.startsWith('/l/')) {
      const redirect = url.searchParams.get('uddg');
      if (redirect) {
        return decodeURIComponent(redirect);
      }
    }

    return url.toString();
  } catch {
    return '';
  }
}

function shouldKeepResearchUrl(rawUrl: string) {
  try {
    const url = new URL(rawUrl);
    if (!['http:', 'https:'].includes(url.protocol)) return false;

    const hostname = url.hostname.replace(/^www\./i, '').toLowerCase();
    if (RESEARCH_BLOCKED_HOSTS.some((blocked) => hostname === blocked || hostname.endsWith(`.${blocked}`))) {
      return false;
    }

    if (/search|tag|category|blog|article/i.test(url.pathname)) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

function extractDuckDuckGoResults(html: string, query: string): SearchResultCandidate[] {
  const matches = html.matchAll(
    /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]+class="[^"]*result__snippet[^"]*"[^>]*>|<div[^>]+class="[^"]*result__snippet[^"]*"[^>]*>)([\s\S]*?)(?:<\/a>|<\/div>)/gi
  );

  const results: SearchResultCandidate[] = [];
  for (const match of matches) {
    const url = decodeDuckDuckGoUrl(match[1]);
    if (!url || !shouldKeepResearchUrl(url)) continue;

    const title = stripHtml(match[2]);
    const snippet = stripHtml(match[3]);
    if (!title || title.length < 3) continue;

    results.push({
      title,
      url,
      snippet,
      query,
      source: 'DuckDuckGo',
    });
  }

  return results;
}

async function fetchDuckDuckGoResults(query: string): Promise<SearchResultCandidate[]> {
  try {
    const response = await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'text/html,application/xhtml+xml',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) return [];

    const html = await response.text();
    return extractDuckDuckGoResults(html, query);
  } catch (error) {
    console.error('DuckDuckGo search failed for query', query, error);
    return [];
  }
}

function extractMetaDescription(html: string) {
  const match = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)
    || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i);
  return match?.[1] ? decodeHtmlEntities(match[1]).trim() : '';
}

function extractHeadingTexts(html: string, tagName: 'h1' | 'h2', limit: number) {
  return Array.from(html.matchAll(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\/${tagName}>`, 'gi')))
    .map((match) => stripHtml(match[1]))
    .filter(Boolean)
    .slice(0, limit);
}

function extractActionLabels(html: string, limit: number) {
  const actions = Array.from(
    html.matchAll(/<(?:a|button)[^>]*>([\s\S]*?)<\/(?:a|button)>/gi)
  )
    .map((match) => stripHtml(match[1]))
    .filter((label) => label.length >= 2 && label.length <= 40)
    .filter((label) => /(contact|get|book|quote|demo|shop|learn|view|start|discover|browse|schedule)/i.test(label));

  return Array.from(new Set(actions)).slice(0, limit);
}

function inferVisualSignals(html: string, headings: string[], ctas: string[]) {
  const signals: string[] = [];

  if (/<video|youtube\.com|vimeo\.com/i.test(html)) {
    signals.push('motion-led hero or embedded video');
  }

  if (/linear-gradient|gradient/i.test(html)) {
    signals.push('gradient-heavy accent treatment');
  }

  if ((html.match(/<img\b/gi) || []).length >= 12) {
    signals.push('imagery-heavy storytelling');
  }

  if ((html.match(/<section\b/gi) || []).length >= 6) {
    signals.push('long-scroll narrative sectioning');
  }

  if (/testimonial|review|client/i.test(`${html} ${headings.join(' ')}`)) {
    signals.push('trust and social proof modules');
  }

  if (/pricing|plan|package/i.test(`${html} ${headings.join(' ')}`)) {
    signals.push('package or pricing comparison section');
  }

  if (ctas.some((label) => /quote|book|schedule|contact/i.test(label))) {
    signals.push('high-intent CTA pattern');
  }

  return signals.slice(0, 5);
}

async function enrichResearchCandidate(candidate: SearchResultCandidate): Promise<GeneratedSiteResearchReference> {
  const domain = (() => {
    try {
      return new URL(candidate.url).hostname.replace(/^www\./i, '');
    } catch {
      return '';
    }
  })();

  try {
    const response = await fetch(candidate.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'text/html,application/xhtml+xml',
      },
      cache: 'no-store',
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
    });

    if (!response.ok) {
      return {
        ...candidate,
        domain,
      };
    }

    const html = await response.text();
    const description = extractMetaDescription(html);
    const headings = [...extractHeadingTexts(html, 'h1', 2), ...extractHeadingTexts(html, 'h2', 5)].slice(0, 6);
    const ctas = extractActionLabels(html, 6);
    const visualSignals = inferVisualSignals(html, headings, ctas);

    return {
      ...candidate,
      domain,
      description,
      headings,
      ctas,
      sectionHints: headings,
      visualSignals,
    };
  } catch (error) {
    console.error('Research fetch failed for URL', candidate.url, error);
    return {
      ...candidate,
      domain,
    };
  }
}

async function fetchIndustryResearchReferences(
  profile: IndustryProfile,
  brief: GenerationBrief | null,
  userPrompt: string
): Promise<GeneratedSiteResearchReference[]> {
  const queries = buildIndustrySearchQueries(profile, brief, userPrompt);
  const seenUrls = new Set<string>();
  const collected: SearchResultCandidate[] = [];

  for (const query of queries) {
    const results = await fetchDuckDuckGoResults(query);
    for (const result of results) {
      if (seenUrls.has(result.url)) continue;
      seenUrls.add(result.url);
      collected.push(result);
      if (collected.length >= 5) break;
    }

    if (collected.length >= 5) break;
  }

  const enriched = await Promise.all(collected.slice(0, 5).map((candidate) => enrichResearchCandidate(candidate)));
  return enriched.slice(0, 5);
}

function buildFallbackDesignPlan(
  profile: IndustryProfile,
  requestedSections: RequestedGenerationSection[]
): GeneratedSiteDesignPlan {
  const sectionOrder = requestedSections.length > 0 ? requestedSections : ['hero', 'about', 'services', 'primaryCta', 'contact'];

  return {
    summary: `Create an original, premium ${profile.label.toLowerCase()} landing page with stronger hierarchy and a distinct visual premise.`,
    visualDirection: profile.designDirection,
    layoutDirection: `Use a clear narrative flow across ${sectionOrder.join(', ')} with at least two visually distinct section treatments and mobile-first stacking.`,
    hybridStrategy: 'Blend the strongest recurring industry patterns without copying any single site directly.',
    sectionOrder,
    sectionBlueprints: sectionOrder.map((section) => ({
      section,
      objective: `Make the ${section} section feel specific to the business and useful for conversion.`,
      layout: 'Use a composition that differs from adjacent sections and avoids repeated card-grid rhythm.',
      styling: 'Keep the section polished, responsive, and aligned with the chosen visual direction.',
      mobile: 'Ensure the section stacks cleanly and preserves hierarchy on smaller screens.',
    })),
  };
}

function buildGeminiDesignPlanPrompt(
  userPrompt: string,
  profile: IndustryProfile,
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  researchReferences: GeneratedSiteResearchReference[],
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[]
) {
  const structuredBrief = brief
    ? JSON.stringify(
        {
          ...brief,
          selectedSections: requestedSections,
        },
        null,
        2
      )
    : 'null';

  const researchSnapshot = JSON.stringify(researchReferences, null, 2);

  return `You are stage 1 of a landing-page generation pipeline.
Return ONLY valid JSON. No markdown fences. No commentary.

Your job:
1. Review the business brief and detected industry.
2. Review the top researched industry websites.
3. Synthesize an original hybrid design plan that borrows patterns, hierarchy, and layout ideas without copying protected expression.

Return JSON with this exact shape:
{
  "summary": string,
  "visualDirection": string,
  "layoutDirection": string,
  "hybridStrategy": string,
  "sectionOrder": string[],
  "sectionBlueprints": [
    {
      "section": string,
      "objective": string,
      "layout": string,
      "styling": string,
      "mobile": string
    }
  ]
}

Rules:
- Respect selectedSections as a hard constraint when provided.
- Reference recurring patterns from the researched sites, but do not copy any one site verbatim.
- The plan must explicitly describe how the page should feel, how sections should be ordered, and how visual variety should be maintained.
- The sectionBlueprints array must include one entry for every selected section, or for the main sections you recommend when selectedSections is empty.
- Keep the plan practical for a section-by-section React/Tailwind implementation.
- Emphasize mobile responsiveness and accuracy.
- A single section-design reference has already been selected for each supported section. Use it as the primary layout/style cue for that section instead of blending multiple same-section ideas.

Detected industry:
- ${profile.label}

Base industry direction:
- ${profile.designDirection}

Structured brief:
${structuredBrief}

Top researched industry sites:
${researchSnapshot}

Selected section design references:
${formatSelectedSectionDesigns(selectedSectionDesigns)}

User brief:
${userPrompt}`;
}

async function callGeminiDesignPlan(
  userPrompt: string,
  profile: IndustryProfile,
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  researchReferences: GeneratedSiteResearchReference[],
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[]
): Promise<GeneratedSiteDesignPlan> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildFallbackDesignPlan(profile, requestedSections);
  }

  try {
    const parsed = await callGeminiJson(
      buildGeminiDesignPlanPrompt(
        userPrompt,
        profile,
        brief,
        requestedSections,
        researchReferences,
        selectedSectionDesigns
      )
    );

    return {
      ...buildFallbackDesignPlan(profile, requestedSections),
      ...parsed,
      sectionOrder: Array.isArray(parsed?.sectionOrder)
        ? parsed.sectionOrder.map((value: unknown) => String(value)).filter(Boolean)
        : buildFallbackDesignPlan(profile, requestedSections).sectionOrder,
      sectionBlueprints: Array.isArray(parsed?.sectionBlueprints)
        ? parsed.sectionBlueprints
            .map((item: any) => ({
              section: String(item?.section || '').trim(),
              objective: String(item?.objective || '').trim(),
              layout: String(item?.layout || '').trim(),
              styling: String(item?.styling || '').trim(),
              mobile: String(item?.mobile || '').trim(),
            }))
            .filter((item: { section: string }) => item.section)
        : buildFallbackDesignPlan(profile, requestedSections).sectionBlueprints,
    };
  } catch (error) {
    console.error('Gemini design plan generation failed', error);
    return buildFallbackDesignPlan(profile, requestedSections);
  }
}

function buildIndustryDesignGuidance(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[]
) {
  const inspirationBlock = inspirationReferences.length
    ? inspirationReferences
        .map((reference, index) => `${index + 1}. ${reference.title} (${reference.url})`)
        .join('\n')
    : 'No live Awwwards references were available. Rely on established premium patterns for this industry instead.';

  return `
Detected industry:
- ${profile.label}

Industry design direction:
- ${profile.designDirection}

Industry UX priorities:
- ${profile.uxPriorities.join('\n- ')}

Clutter guardrails:
- ${profile.clutterGuardrails.join('\n- ')}

External inspiration references (best effort from Awwwards):
${inspirationBlock}

Synthesis rule:
- Use these references only to understand recurring patterns, composition ideas, pacing, and hierarchy.
- Do NOT copy branding, text, imagery, layout one-to-one, or any distinctive protected creative expression.
- Create an original hybrid page tailored to the user brief.
`;
}

function buildLayoutGuidance() {
  return `
Layout expectations:
- You are responsible for designing the entire layout, pacing, and section composition based on the brief and detected industry.
- Do NOT reuse or mirror any predefined page pattern. Treat each site as a fresh layout informed only by the business, audience, and goals.
- Choose a section order, grouping, and visual hierarchy that makes sense for this specific offer rather than following a fixed blueprint.
- You may reuse high-level industry patterns (for example, trust-first flows for local services), but avoid making pages feel like renamed copies.
`;
}

function buildVisualLanguageGuidance(profile: IndustryProfile) {
  const industryDirection = (() => {
    switch (profile.key) {
      case 'security':
        return [
          'Use command-center discipline: harder edges, stronger information framing, restrained accent color, and a sense of operational authority.',
          'Favor darker anchor surfaces, dense contrast, and credible product framing over airy startup softness.',
          'Make proof feel procedural and grounded rather than celebratory or decorative.',
        ];
      case 'moving':
        return [
          'Use reassuring service visuals: bright surfaces, clear route-like directionality, practical trust blocks, and strong quote intent.',
          'Make the page feel capable and organized rather than abstract or conceptual.',
          'Use imagery and card framing that imply crews, homes, logistics, and careful handling rather than generic business scenes.',
        ];
      case 'solar':
        return [
          'Use sunlit contrast, clean environmental polish, and a savings-forward visual hierarchy.',
          'Favor bright atmospheric gradients, warm highlights, and clean technical credibility.',
          'Let proof and trust feel optimistic and concrete, not corporate or sterile.',
        ];
      case 'dental':
      case 'healthcare':
        return [
          'Use calm, hygienic spacing with soft surface contrast and reassuring visual pacing.',
          'Favor clarity, accessibility, and trust over dramatic density or aggressive marketing energy.',
          'Keep forms, credentials, and treatment/service framing composed and low-friction.',
        ];
      case 'legal':
        return [
          'Use restrained editorial authority with premium typography and disciplined contrast.',
          'Favor confident structure and dark accents over bright startup palettes or playful card stacks.',
          'Keep the overall tone serious, composed, and trust-heavy.',
        ];
      case 'real-estate':
        return [
          'Use larger image-led compositions, elegant copy framing, and premium listing-style rhythm.',
          'Favor aspirational breathing room and visual restraint over generic service-grid layouts.',
          'Let imagery and section pacing carry emotion before proof modules appear.',
        ];
      case 'agency':
        return [
          'Use stronger editorial contrast, bolder headline framing, and a more curated showcase rhythm.',
          'Favor asymmetric composition, selective proof, and a visible point of view.',
          'Do not make the page feel like a standard SaaS website with agency copy pasted in.',
        ];
      case 'finance':
        return [
          'Use measured confidence, data-aware restraint, and clean premium seriousness.',
          'Favor precision, legibility, and sparing proof modules over decorative gradients or busy cards.',
          'Let metrics feel earned and sparse rather than omnipresent.',
        ];
      case 'restaurant':
        return [
          'Use appetite, atmosphere, and tactile contrast as the main visual drivers.',
          'Favor fewer stronger scenes and menu cues instead of many small utility cards.',
          'Make the page feel sensory and place-based rather than software-like.',
        ];
      case 'fitness':
        return [
          'Use energetic rhythm, sharper contrast, and decisive section transitions.',
          'Favor momentum and physicality without collapsing into visual chaos.',
          'Make transformation and action feel immediate on first scroll.',
        ];
      case 'education':
        return [
          'Use structured progression, curriculum-style hierarchy, and motivating trust cues.',
          'Favor clear visual sequencing over broad marketing collage layouts.',
          'Make learning outcomes and instructor or program credibility feel central.',
        ];
      case 'ecommerce':
        return [
          'Use merchandising logic: stronger product framing, contrast between hero and product moments, and cleaner buy paths.',
          'Favor fewer standout product or category moments over catalog-like overload.',
          'Keep the page retail-forward, not service-site generic.',
        ];
      default:
        return [
          'Use a premium, business-specific visual language with calm spacing and clear hierarchy.',
          'Favor distinct composition choices and stronger section pacing over default startup patterns.',
          'Keep the result polished, commercial, and clearly tailored to the offer.',
        ];
    }
  })();

  const templateVariation = [
    'Design the layout fresh for this specific brief instead of reusing a fixed page skeleton.',
    'Vary section composition, pacing, and anchoring so outputs do not feel like lightly reworded versions of the same layout.',
    'Let the industry, audience, and business goals drive structure rather than any predefined layout family.',
  ];

  return `
Visual language guidance:
- ${industryDirection.join('\n- ')}

Variation guidance:
- ${templateVariation.join('\n- ')}

Anti-generic quality bar:
- The page must not feel like a renamed generic SaaS landing page.
- Avoid stock section titles when a more business-specific framing is possible.
- Avoid repeating the same card treatment, same background treatment, and same grid rhythm section after section.
- At least two sections should have a noticeably different composition or surface treatment from the rest of the page.
`;
}

function normalizePromptCopy(value: string) {
  return value.trim().replace(/^['"“”]+|['"“”]+$/g, '').trim();
}

function extractPromptLine(prompt: string, labels: string[]) {
  for (const label of labels) {
    const pattern = new RegExp(`${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:\\s*(.+)`, 'i');
    const match = prompt.match(pattern);
    if (match?.[1]) {
      const value = match[1].split(/\r?\n/)[0]?.trim();
      if (value) return normalizePromptCopy(value);
    }
  }

  return undefined;
}

function extractPromptList(prompt: string, label: string) {
  const value = extractPromptLine(prompt, [label]);
  if (!value) return [] as string[];

  return value
    .split(',')
    .map((item) => normalizePromptCopy(item))
    .filter(Boolean);
}

function extractSectionBlock(prompt: string, headerTerms: string[], stopTerms: string[]) {
  const lines = prompt.split(/\r?\n/);
  const startIndex = lines.findIndex((line) => headerTerms.some((term) => line.toLowerCase().includes(term.toLowerCase())));
  if (startIndex === -1) return '';

  const collected: string[] = [];
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) continue;
    if (stopTerms.some((term) => trimmed.toLowerCase().includes(term.toLowerCase()))) break;
    collected.push(trimmed.replace(/^[-*>\d.\s]+/, '').trim());
  }

  return collected.join('\n');
}

function extractColonPairs(block: string) {
  return block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(/^([^:]+):\s*(.+)$/);
      if (!match) return null;
      return {
        title: normalizePromptCopy(match[1]),
        description: normalizePromptCopy(match[2]),
      };
    })
    .filter(Boolean) as Array<{ title: string; description: string }>;
}

function buildPromptSeedContent(userPrompt: string) {
  const brandName =
    extractPromptLine(userPrompt, ['Logo', 'Brand Name']) ||
    userPrompt.match(/project\s*:\s*.*?for\s+([^,\n.]+)/i)?.[1]?.trim();
  const navLinks = extractPromptList(userPrompt, 'Links');
  const featureBlock = extractSectionBlock(userPrompt, ['feature grid', 'features'], ['operational dna', 'trust/security', 'footer', 'instructions']);
  const syncBlock = extractSectionBlock(userPrompt, ['three-way sync', 'three-way sync section'], ['feature grid', 'operational dna', 'trust/security', 'footer', 'instructions']);
  const featureItems = extractColonPairs(featureBlock);
  const syncItems = extractColonPairs(syncBlock);
  const aboutBody = extractPromptLine(userPrompt, ['The "Operational DNA" Section', 'Operational DNA Section', 'Operational DNA']);
  const primaryHeroCta = extractPromptLine(userPrompt, ['Primary CTA']);
  const secondaryHeroCta = extractPromptLine(userPrompt, ['Secondary CTA']);
  const navCta = extractPromptLine(userPrompt, ['CTA Button']);
  const heroTitle = extractPromptLine(userPrompt, ['Headline']);
  const heroSubtitle = extractPromptLine(userPrompt, ['Sub-headline', 'Sub-headline', 'Subheadline']);
  const footerCta = extractPromptLine(userPrompt, ['final CTA']);

  return {
    nav: {
      logoText: brandName,
      links: navLinks.length
        ? navLinks.map((label) => ({
            label,
            href: label.toLowerCase().includes('pricing') ? '#pricing' : label.toLowerCase().includes('feature') || label.toLowerCase().includes('platform') ? '#services' : '#about',
          }))
        : undefined,
      cta: navCta
        ? {
            label: navCta,
            href: '#contact',
            variant: 'primary',
          }
        : undefined,
    },
    hero: {
      title: heroTitle,
      subtitle: heroSubtitle,
      ctas:
        primaryHeroCta || secondaryHeroCta
          ? [
              ...(primaryHeroCta ? [{ label: primaryHeroCta, href: '#contact', variant: 'primary' as const }] : []),
              ...(secondaryHeroCta ? [{ label: secondaryHeroCta, href: '#services', variant: 'secondary' as const }] : []),
            ]
          : undefined,
    },
    about: aboutBody
      ? {
          title: extractPromptLine(userPrompt, ['The "Operational DNA" Section', 'Operational DNA']) || 'About the platform',
          body: aboutBody,
          ctaLabel: 'Learn more',
          ctaHref: '#about',
        }
      : undefined,
    services: featureItems.length
      ? {
          title: extractPromptLine(userPrompt, ['Feature Grid', 'Features']) || 'Core features',
          items: featureItems.map((item) => ({
            title: item.title,
            description: item.description,
          })),
        }
      : undefined,
    howItWorks: syncItems.length
      ? {
          title: extractPromptLine(userPrompt, ['The "Three-Way Sync" Section', 'Three-Way Sync Section', 'Three-Way Sync']) || 'How the system works',
          steps: syncItems.map((item, index) => ({
            title: item.title,
            description: item.description,
            stepLabel: `0${index + 1}`,
          })),
        }
      : undefined,
    primaryCta: footerCta
      ? {
          title: footerCta,
          buttonLabel: footerCta,
          buttonHref: '#contact',
        }
      : undefined,
    contactForm: brandName
      ? {
          title: `Talk to ${brandName}`,
          heading: `Talk to ${brandName}`,
          description: 'Share your rollout goals and we will walk you through the right setup.',
        }
      : undefined,
    footer: {
      logoText: brandName,
      extraText: brandName ? `© ${new Date().getFullYear()} ${brandName}. All rights reserved.` : undefined,
    },
  };
}

function humanizeRequestedSection(section: RequestedGenerationSection) {
  switch (section) {
    case 'hero':
      return 'Home';
    case 'about':
      return 'About';
    case 'services':
      return 'Services';
    case 'howItWorks':
      return 'How it works';
    case 'team':
      return 'Team';
    case 'stats':
      return 'Stats';
    case 'logos':
      return 'Clients';
    case 'testimonials':
      return 'Testimonials';
    case 'portfolio':
      return 'Portfolio';
    case 'pricing':
      return 'Pricing';
    case 'faq':
      return 'FAQ';
    case 'primaryCta':
      return 'Get started';
    case 'contact':
      return 'Contact';
    default:
      return 'Section';
  }
}

function sectionHref(section: RequestedGenerationSection) {
  switch (section) {
    case 'hero':
      return '#top';
    case 'about':
      return '#about';
    case 'services':
      return '#services';
    case 'howItWorks':
      return '#how-it-works';
    case 'team':
      return '#team';
    case 'stats':
      return '#stats';
    case 'logos':
      return '#logos';
    case 'testimonials':
      return '#testimonials';
    case 'portfolio':
      return '#portfolio';
    case 'pricing':
      return '#pricing';
    case 'faq':
      return '#faq';
    case 'primaryCta':
    case 'contact':
      return '#contact';
    default:
      return '#top';
  }
}

function buildNavLinksFromSections(sections: RequestedGenerationSection[]) {
  const ordered: RequestedGenerationSection[] = sections.length > 0 ? sections : ['about', 'services', 'contact'];
  const links = ordered
    .filter((section) => section !== 'hero' && section !== 'primaryCta')
    .map((section) => ({
      label: humanizeRequestedSection(section),
      href: sectionHref(section),
    }));

  if (!links.some((link) => link.href === '#contact')) {
    links.push({ label: 'Contact', href: '#contact' });
  }

  return links.slice(0, 5);
}

function splitBriefStatements(...values: string[]) {
  return values
    .flatMap((value) => value.split(/\r?\n|[.;]+/))
    .map((value) => value.trim())
    .filter(Boolean);
}

function dedupeBriefStatements(values: string[]) {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

function summarizeAudience(brief: GenerationBrief) {
  return brief.targetAudience.trim() || 'the people most likely to benefit from this offer';
}

function describeWebsiteOffer(brief: GenerationBrief) {
  const type = brief.websiteType.trim().toLowerCase();
  if (!type || type === 'landing page') {
    return 'offer';
  }

  return type;
}

function buildPortfolioItems(brief: GenerationBrief) {
  const statements = dedupeBriefStatements(splitBriefStatements(brief.businessPurpose, brief.additionalNotes));
  const audience = summarizeAudience(brief);

  return (statements.length > 0 ? statements : [brief.businessPurpose, `Designed to resonate with ${audience}.`])
    .slice(0, 3)
    .map((statement, index) => ({
      title: index === 0
        ? `${brief.businessName} snapshot`
        : index === 1
          ? 'Audience-focused experience'
          : 'Conversion-ready detail',
      description: statement,
    }));
}

function buildStatsItems(brief: GenerationBrief) {
  const websiteOffer = describeWebsiteOffer(brief);
  const audience = summarizeAudience(brief);

  return [
    {
      value: brief.visualStyle.split(/\s+/).slice(0, 2).join(' ') || 'Modern',
      label: 'Visual direction',
      description: `Designed to feel ${brief.visualStyle.toLowerCase() || 'modern and credible'}.`,
    },
    {
      value: websiteOffer.replace(/website$/i, '').trim() || 'Offer',
      label: 'Site focus',
      description: `Built around the core ${websiteOffer} for ${brief.businessName}.`,
    },
    {
      value: audience.split(/\s+/).slice(0, 3).join(' ') || 'Audience',
      label: 'Primary audience',
      description: `Messaging is shaped for ${audience}.`,
    },
  ];
}

function buildServiceItems(brief: GenerationBrief) {
  const audience = summarizeAudience(brief);
  const websiteOffer = describeWebsiteOffer(brief);
  const statements = dedupeBriefStatements(splitBriefStatements(brief.businessPurpose, brief.additionalNotes));
  const defaults = [
    `${brief.businessName} helps ${audience} through a ${websiteOffer} built around ${brief.businessPurpose.toLowerCase()}.`,
    `Every engagement is shaped to feel ${brief.visualStyle.toLowerCase()} while staying commercially credible and easy to act on.`,
    brief.additionalNotes || `The experience stays focused on clear next steps, helpful guidance, and a fast path to contact.`,
  ];
  const items = (statements.length > 0 ? statements : defaults).slice(0, 3).map((statement, index) => ({
    title: index === 0
      ? 'Core offer'
      : index === 1
        ? 'Audience fit'
        : 'Delivery experience',
    description: statement,
  }));

  if (items.length > 0) return items;

  return [
    {
      title: `What ${brief.businessName} offers`,
      description: brief.businessPurpose,
    },
  ];
}

function buildHowItWorksSteps(brief: GenerationBrief) {
  const audience = summarizeAudience(brief);
  const audienceLine = `Designed for ${audience}.`;

  return [
    {
      title: 'Share your goals',
      description: `Start with the goals behind ${brief.businessName}: ${brief.businessPurpose}`,
      stepLabel: 'Step 1',
    },
    {
      title: 'Shape the right experience',
      description: `${audienceLine} The structure, copy, and conversion path are tuned to the submitted brief.`,
      stepLabel: 'Step 2',
    },
    {
      title: 'Launch and refine',
      description: brief.additionalNotes || `Move into a polished, editable site experience built specifically for ${brief.businessName}.`,
      stepLabel: 'Step 3',
    },
  ];
}

function buildFaqItems(brief: GenerationBrief) {
  const audience = summarizeAudience(brief);

  return [
    {
      question: `Who is ${brief.businessName} built for?`,
      answer: `${brief.businessName} is tailored for ${audience} and built around ${brief.businessPurpose.toLowerCase()}.`,
    },
    {
      question: `What makes ${brief.businessName} different?`,
      answer: brief.additionalNotes || `${brief.businessName} is positioned with a ${brief.visualStyle.toLowerCase()} direction and a clear focus on commercially credible messaging, helpful structure, and easy next steps.`,
    },
    {
      question: 'What happens after I reach out?',
      answer: `Use the contact section to reach ${brief.businessName}, share what you need, and move into the next best step for your ${describeWebsiteOffer(brief)}.`,
    },
  ];
}

function buildPricingPlans(brief: GenerationBrief) {
  const websiteOffer = describeWebsiteOffer(brief);

  return [
    {
      name: 'Starter',
      price: 'Custom',
      billingPeriod: 'Quote',
      description: `A focused starting engagement for teams exploring ${brief.businessName}.`,
      featuresText: `${brief.businessPurpose}\nTailored onboarding\nClear next-step recommendations`,
      ctaLabel: 'Request pricing',
      ctaHref: '#contact',
      featured: false,
    },
    {
      name: 'Growth',
      price: 'Custom',
      billingPeriod: 'Quote',
      description: `Expanded scope for teams that want a more complete ${websiteOffer} around ${brief.businessName}.`,
      featuresText: `Expanded implementation\nPriority collaboration\nConversion-focused refinement`,
      ctaLabel: 'Talk to sales',
      ctaHref: '#contact',
      featured: true,
    },
  ];
}

function parseSocialLinks(value: string) {
  return value
    .split(/\r?\n|,/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const href = /^https?:\/\//i.test(item) ? item : '';
      if (!href) return null;

      let label = 'Social';
      if (/linkedin/i.test(item)) label = 'LinkedIn';
      else if (/instagram/i.test(item)) label = 'Instagram';
      else if (/facebook/i.test(item)) label = 'Facebook';
      else if (/x\.com|twitter/i.test(item)) label = 'X';

      return { label, href };
    })
    .filter(Boolean) as Array<{ label: string; href: string }>;
}

function buildBriefSeedContent(
  brief: GenerationBrief,
  sections: RequestedGenerationSection[]
) {
  const businessName = brief.businessName.trim();
  const websiteType = brief.websiteType.trim() || 'landing page';
  const businessPurpose = brief.businessPurpose.trim();
  const audienceLine = brief.targetAudience ? `Built for ${brief.targetAudience}.` : '';
  const notesLine = brief.additionalNotes ? ` ${brief.additionalNotes}` : '';
  const hasContact = sections.length === 0 || sections.includes('contact');
  const hasPrimaryCta = sections.length === 0 || sections.includes('primaryCta');
  const socialLinks = parseSocialLinks(brief.socialLinks);

  return {
    nav: {
      logoText: businessName,
      links: buildNavLinksFromSections(sections),
      cta: {
        label: hasContact ? 'Contact us' : 'Learn more',
        href: hasContact ? '#contact' : '#about',
        variant: 'primary' as const,
      },
    },
    hero: {
      title: businessPurpose.length <= 78 ? businessPurpose : `${businessName} for ${summarizeAudience(brief)}`,
      subtitle: `${businessName} delivers a ${brief.visualStyle.toLowerCase()} ${websiteType.toLowerCase()} for ${summarizeAudience(brief)}. ${businessPurpose}${notesLine}`.trim(),
      badge: `${brief.visualStyle || 'Tailored'} ${websiteType}`.trim(),
      ctas: [
        {
          label: hasContact ? 'Start a conversation' : 'Explore the offer',
          href: hasContact ? '#contact' : '#services',
          variant: 'primary' as const,
        },
        {
          label: sections.includes('pricing') ? 'See pricing' : 'Learn more',
          href: sections.includes('pricing') ? '#pricing' : '#about',
          variant: 'secondary' as const,
        },
      ],
    },
    about: {
      title: `Built around ${businessName}`,
      body: `${businessPurpose}${audienceLine ? ` ${audienceLine}` : ''}${notesLine}`.trim(),
      ctaLabel: sections.includes('services') ? 'Explore services' : 'Get in touch',
      ctaHref: '#services',
    },
    services: {
      title: `${businessName} offer`,
      items: buildServiceItems(brief),
    },
    howItWorks: {
      title: `How ${businessName} works`,
      subtitle: 'A clear path from first impression to confident action.',
      steps: buildHowItWorksSteps(brief),
    },
    team: {
      title: `Meet the ${businessName} team`,
      members: [
        {
          name: `${businessName} leadership`,
          role: 'Strategy and client guidance',
          bio: `Focused on turning ${businessPurpose.toLowerCase()} into a polished, conversion-ready experience.`,
        },
      ],
    },
    stats: {
      title: `${businessName} at a glance`,
      subtitle: 'Core signals pulled directly from the submitted brief.',
      items: buildStatsItems(brief),
    },
    portfolio: {
      title: `${businessName} in action`,
      items: buildPortfolioItems(brief),
    },
    pricing: {
      title: `Pricing for ${businessName}`,
      subtitle: 'Choose the path that best fits your goals.',
      plans: buildPricingPlans(brief),
    },
    faq: {
      title: `Questions about ${businessName}`,
      subtitle: 'Clear answers before you reach out.',
      items: buildFaqItems(brief),
    },
    primaryCta: hasPrimaryCta
      ? {
          title: `Ready to work with ${businessName}?`,
          description: brief.additionalNotes || `Tell us what you need and we will help you choose the right next step.`,
          label: brief.visualStyle || 'Tailored for your business',
          buttonLabel: 'Get in touch',
          buttonHref: '#contact',
        }
      : undefined,
    contactForm: {
      title: `Contact ${businessName}`,
      heading: `Contact ${businessName}`,
      description: `Tell us about your goals for ${websiteType.toLowerCase()} and we will get back to you.`,
    },
    contactInfo: {
      email: brief.contactEmail || undefined,
      phone: brief.phoneNumber || undefined,
      address: brief.targetAudience ? `Serving ${brief.targetAudience}` : undefined,
    },
    footer: {
      logoText: businessName,
      navLinks: buildNavLinksFromSections(sections),
      socialLinks,
      extraText: `© ${new Date().getFullYear()} ${businessName}. All rights reserved.`,
    },
  };
}

function applyExplicitBriefSectionPlan(plan: OptionalSectionPlan, sections: RequestedGenerationSection[]) {
  if (sections.length === 0) return plan;

  const wants = (section: RequestedGenerationSection) => sections.includes(section);

  return {
    ...plan,
    stats: wants('stats'),
    logos: wants('logos'),
    testimonials: wants('testimonials'),
    pricing: wants('pricing'),
    faq: wants('faq'),
    reasons: {
      ...plan.reasons,
      stats: wants('stats') ? 'Explicitly requested in the form.' : 'Not selected in the form.',
      logos: wants('logos') ? 'Explicitly requested in the form.' : 'Not selected in the form.',
      testimonials: wants('testimonials') ? 'Explicitly requested in the form.' : 'Not selected in the form.',
      pricing: wants('pricing') ? 'Explicitly requested in the form.' : 'Not selected in the form.',
      faq: wants('faq') ? 'Explicitly requested in the form.' : 'Not selected in the form.',
    },
  };
}

function disableToggleItems<T extends { enabled: boolean }>(items: T[]) {
  return items.map((item) => ({ ...item, enabled: false }));
}

function applyBriefSelectionToAdminContent(
  content: AdminLandingPageContent,
  brief: GenerationBrief | null,
  sections: RequestedGenerationSection[]
) {
  if (!brief && sections.length === 0) return content;

  const hasExplicitSelection = sections.length > 0;
  const wants = (section: RequestedGenerationSection) => !hasExplicitSelection || sections.includes(section);
  const navLinks = buildNavLinksFromSections(sections).map((link) => ({ ...link, enabled: true }));
  const footerLinks = buildNavLinksFromSections(sections).map((link) => ({ ...link, enabled: true }));
  const socialLinks = brief ? parseSocialLinks(brief.socialLinks).map((link) => ({ ...link, icon: '', enabled: true })) : content.footer.socialLinks;

  return {
    ...content,
    nav: {
      ...content.nav,
      logoText: brief?.businessName || content.nav.logoText,
      links: [...navLinks, ...disableToggleItems(content.nav.links)].slice(0, content.nav.links.length),
      cta: {
        ...content.nav.cta,
        label: wants('contact') ? content.nav.cta.label || 'Contact us' : 'Learn more',
        href: wants('contact') ? '#contact' : '#about',
        enabled: true,
      },
    },
    about: {
      ...content.about,
      enabled: wants('about'),
    },
    services: {
      ...content.services,
      enabled: wants('services'),
    },
    howItWorks: {
      ...content.howItWorks,
      enabled: wants('howItWorks'),
    },
    team: {
      ...content.team,
      enabled: wants('team'),
    },
    stats: {
      ...content.stats,
      enabled: wants('stats'),
    },
    logos: {
      ...content.logos,
      enabled: wants('logos'),
    },
    testimonials: {
      ...content.testimonials,
      enabled: wants('testimonials'),
    },
    portfolio: {
      ...content.portfolio,
      enabled: wants('portfolio'),
    },
    pricing: {
      ...content.pricing,
      enabled: wants('pricing'),
    },
    faq: {
      ...content.faq,
      enabled: wants('faq'),
    },
    primaryCta: {
      ...content.primaryCta,
      enabled: wants('primaryCta'),
    },
    contactForm: {
      ...content.contactForm,
      enabled: wants('contact'),
      title: brief?.businessName ? `Contact ${brief.businessName}` : content.contactForm.title,
      description: brief?.additionalNotes || content.contactForm.description,
    },
    contactInfo: {
      ...content.contactInfo,
      enabled: wants('contact'),
      email: brief?.contactEmail || content.contactInfo.email,
      phone: brief?.phoneNumber || content.contactInfo.phone,
      address: content.contactInfo.address,
    },
    footer: {
      ...content.footer,
      logoText: brief?.businessName || content.footer.logoText,
      navLinks: [...footerLinks, ...disableToggleItems(content.footer.navLinks)].slice(0, content.footer.navLinks.length),
      socialLinks: socialLinks.length > 0
        ? [...socialLinks, ...disableToggleItems(content.footer.socialLinks)].slice(0, content.footer.socialLinks.length)
        : content.footer.socialLinks,
      extraText: brief?.businessName
        ? `© ${new Date().getFullYear()} ${brief.businessName}. All rights reserved.`
        : content.footer.extraText,
    },
  };
}

function buildSelectedRuntimeContent(
  content: LandingPageContent,
  brief: GenerationBrief | null,
  sections: RequestedGenerationSection[]
) {
  if (sections.length === 0) {
    return content;
  }

  return serializeAdminContent(applyBriefSelectionToAdminContent(createAdminContent(content), brief, sections));
}

function buildOptionalSectionPlan(userPrompt: string): OptionalSectionPlan {
  const text = userPrompt.toLowerCase();
  const mode = detectBusinessMode(userPrompt);
  const sectionRequests = detectRequestedSections(userPrompt);

  const hasSaasSignals = includesAny(text, [
    'saas',
    'software',
    'app',
    'platform',
    'startup',
    'dashboard',
    'productivity',
    'api',
  ]);
  const hasServiceSignals = includesAny(text, [
    'agency',
    'consulting',
    'consultant',
    'service',
    'studio',
    'firm',
    'clinic',
    'law',
    'solar',
    'marketing',
    'coaching',
    'real estate',
    'finance',
    'healthcare',
  ]);
  const hasMovingSignals = includesAny(text, [
    'moving company',
    'moving service',
    'movers',
    'moving',
    'relocation',
    'packing',
    'storage',
    'long-distance',
    'long distance',
    'local move',
    'office move',
    'residential move',
  ]);
  const hasHighConsiderationSignals = includesAny(text, [
    'book demo',
    'consultation',
    'enterprise',
    'security',
    'compliance',
    'migration',
    'implementation',
    'roi',
    'contract',
    'quote',
    'audit',
    'diagnostic',
  ]);

  const explicitPricing = includesAny(text, [
    'pricing',
    'price',
    'plans',
    'tiers',
    'subscription',
    'monthly',
    'annual',
    'free trial',
    'starter plan',
    'package',
    'packages',
    'estimate',
    'estimates',
    'quote',
    'quotes',
  ]);

  const explicitLogos = includesAny(text, [
    'trusted by',
    'clients include',
    'customers include',
    'partners',
    'partner',
    'featured in',
    'press',
    'certified',
    'certification',
    'backed by',
    'enterprise',
    'brands',
  ]);

  const explicitTestimonials = includesAny(text, [
    'testimonial',
    'testimonials',
    'review',
    'reviews',
    'social proof',
    'case study',
    'success story',
  ]);

  const explicitStats = includesAny(text, [
    'roi',
    'conversion',
    'performance',
    'growth',
    'results',
    'analytics',
    'revenue',
    'savings',
    'metric',
    'metrics',
    '%',
    'kpi',
  ]);

  const explicitFaq = includesAny(text, [
    'faq',
    'frequently asked',
    'objection',
    'questions',
    'security',
    'compliance',
    'implementation',
    'migration',
    'pricing',
    'quote',
  ]);

  let pricing = explicitPricing || sectionRequests.requested.pricing;
  let logos = explicitLogos || sectionRequests.requested.logos;
  let testimonials = explicitTestimonials || sectionRequests.requested.testimonials;
  let stats = explicitStats || sectionRequests.requested.stats;
  let faq = explicitFaq || sectionRequests.requested.faq;

  switch (mode) {
    case 'saas':
      pricing = pricing || hasSaasSignals;
      stats = stats || true;
      faq = faq || pricing || hasHighConsiderationSignals;
      testimonials = testimonials || includesAny(text, ['customer', 'users', 'adoption']);
      break;
    case 'service-business':
      testimonials = testimonials || true;
      stats = stats || includesAny(text, ['results', 'roi', 'savings', 'performance']);
      faq = faq || hasHighConsiderationSignals || hasMovingSignals;
      pricing = pricing || hasMovingSignals || includesAny(text, ['package', 'packages', 'retainer', 'estimate', 'estimates', 'quote']);
      break;
    case 'local-business':
      testimonials = testimonials || true;
      faq = faq || hasMovingSignals || includesAny(text, ['appointment', 'insurance', 'service area', 'hours']);
      logos = logos || includesAny(text, ['certified', 'licensed', 'award']);
      pricing = pricing || hasMovingSignals || includesAny(text, ['package', 'packages', 'membership', 'estimate', 'estimates', 'quote']);
      stats = stats && includesAny(text, ['years', 'customers', 'jobs completed', 'rating']);
      break;
    case 'enterprise-b2b':
      logos = logos || true;
      testimonials = testimonials || true;
      faq = true;
      stats = stats || true;
      pricing = pricing || false;
      break;
    default:
      pricing = pricing || hasSaasSignals;
      testimonials = testimonials || hasServiceSignals || hasHighConsiderationSignals;
      stats = stats || hasSaasSignals;
      faq = faq || pricing || hasHighConsiderationSignals;
      break;
  }

  if (sectionRequests.requested.pricing) pricing = true;
  if (sectionRequests.requested.stats) stats = true;
  if (sectionRequests.requested.logos) logos = true;
  if (sectionRequests.requested.testimonials) testimonials = true;
  if (sectionRequests.requested.faq) faq = true;

  const modeReasonPrefix = `Detected mode: ${modeLabel(mode)}.`;

  return {
    mode,
    stats,
    logos,
    testimonials,
    pricing,
    faq,
    reasons: {
      stats: stats
        ? hasSaasSignals
          ? `${modeReasonPrefix} Include stats because this offer should show measurable proof and outcomes.`
          : `${modeReasonPrefix} Include stats because the brief emphasizes outcomes, performance, or measurable proof.`
        : `${modeReasonPrefix} Avoid stats unless the brief clearly implies measurable proof, ROI, or performance outcomes.`,
      logos: logos
        ? `${modeReasonPrefix} Include a logo strip because this mode benefits from visible trust markers such as clients, partners, certifications, or press.`
        : `${modeReasonPrefix} Avoid logo strips unless the brief implies known clients, partners, certifications, or press mentions.`,
      testimonials: testimonials
        ? `${modeReasonPrefix} Include testimonials because this offer benefits from trust-building and social proof.`
        : `${modeReasonPrefix} Avoid testimonials unless the brief implies reviews, case studies, or higher-consideration trust needs.`,
      pricing: pricing
        ? `${modeReasonPrefix} Include pricing because this mode supports plans, packages, subscriptions, or explicit commercial offers.`
        : `${modeReasonPrefix} Avoid pricing unless the brief clearly implies transparent packages, subscriptions, or plan tiers.`,
      faq: faq
        ? `${modeReasonPrefix} Include FAQ because the offer appears objection-sensitive, high-consideration, or pricing-driven.`
        : `${modeReasonPrefix} Avoid FAQ unless the offer likely triggers implementation, pricing, or trust objections.`,
    },
  };
}

function buildSectionStrategyGuidance(userPrompt: string) {
  const plan = buildOptionalSectionPlan(userPrompt);

  return `
Detected business mode:
- ${modeLabel(plan.mode)}

Optional section strategy:
- Stats: ${plan.reasons.stats}
- Logos: ${plan.reasons.logos}
- Testimonials: ${plan.reasons.testimonials}
- Pricing: ${plan.reasons.pricing}
- FAQ: ${plan.reasons.faq}
`;
}

function applyOptionalSectionPlan(content: LandingPageContent, plan: OptionalSectionPlan): LandingPageContent {
  return {
    ...content,
    stats: plan.stats ? content.stats : { title: '', subtitle: '', items: [] },
    logos: plan.logos ? content.logos : { title: '', subtitle: '', items: [] },
    testimonials: plan.testimonials ? content.testimonials : { title: '', subtitle: '', items: [] },
    pricing: plan.pricing ? content.pricing : { title: '', subtitle: '', plans: [] },
    faq: plan.faq ? content.faq : { title: '', subtitle: '', items: [] },
  };
}

function buildGeminiPrompt(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[],
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  contentSnapshot: LandingPageContent
) {
  const strategyGuidance = buildSectionStrategyGuidance(userPrompt);
  const industryGuidance = buildIndustryDesignGuidance(userPrompt, profile, inspirationReferences);
  const visualLanguageGuidance = buildVisualLanguageGuidance(profile);
  const explicitSectionGuidance = buildExplicitSectionRequirements(userPrompt);
  const layoutGuidance = buildLayoutGuidance();
  const structuredBrief = brief
    ? JSON.stringify(
        {
          ...brief,
          selectedSections: requestedSections,
        },
        null,
        2
      )
    : 'null';
  const contentDraft = JSON.stringify(contentSnapshot, null, 2);


  return `You are an expert product designer and senior frontend engineer.
Generate ONLY a single React component using modern, beautiful, production-quality React and JSX (not TypeScript, no type annotations, no interfaces) that represents a highly polished, responsive landing page for the brief below.

Visual style:
- Create a premium, conversion-focused marketing experience that feels professionally art directed, not like a generic pattern.
- Choose a clear visual premise that fits the business and carry it consistently across typography, spacing, surfaces, and proof modules.
- Use strong typography hierarchy, deliberate spacing rhythm, refined color contrast, and visually distinct section compositions.
- Favor polished depth with gradients, cards, overlays, framing, and subtle motion only where it supports the design.
- Keep the result beautiful on desktop and mobile, with clean stacking and elegant spacing.
- Default to a light visual theme with bright surfaces and dark text unless the user brief explicitly requests dark mode, a dark hero, or a night-style aesthetic.
- When icons are useful, use react-icons from the provided global Icons object instead of inline SVG.
- Available icon components are only these from Icons.fi: FiArrowRight, FiAward, FiBarChart2, FiBriefcase, FiCheckCircle, FiChevronDown, FiChevronRight, FiClock, FiGlobe, FiLayers, FiMail, FiMapPin, FiPhone, FiPlay, FiShield, FiStar, FiSun, FiTrendingUp, FiUsers, FiZap.
- Make the page feel curated rather than busy. Prefer fewer, stronger sections and clear spacing over dense layouts.
- Diversify the design across outputs. Vary composition, section pacing, card treatments, headline framing, and proof layouts so outputs do not all feel like the same landing page with new copy.
- Use the brief and industry to create a distinct visual language instead of defaulting to the same generic SaaS arrangement every time.
- Avoid the default pattern of: isolated navbar, generic hero, three cards, stat row, testimonials, CTA. If that structure appears, substantially recompose at least part of it.
- Let one or two sections become signature moments with stronger contrast, framing, or spatial treatment.
- A centered hero followed by a sequence of near-identical rounded card grids is not acceptable.
- The page should look like a designed landing page for this business category, not a polished wireframe.

Tailwind implementation rules:
- Use Tailwind utility classes as the primary styling system. The output should feel intentionally Tailwind-native, not like generic HTML with random utility classes attached.
- Prefer consistent layout shells such as mx-auto with max-w-6xl or max-w-7xl and horizontal padding like px-6 sm:px-8 lg:px-10.
- Prefer section spacing that follows a deliberate scale, for example py-16 md:py-24 or py-20 md:py-28, instead of inconsistent one-off spacing.
- Prefer a disciplined palette built from Tailwind tokens. Use neutrals such as slate, zinc, stone, or neutral plus one or two accent families that match the brief.
- Prefer rounded-2xl or rounded-3xl, layered shadows, borders, and surface contrast over generic flat boxes.
- Avoid relying on the generic container class if a clearer max-width shell makes the layout more intentional.
- Avoid inline style objects except when truly necessary for dynamic backgroundImage values. Prefer regular img elements and Tailwind utilities for presentation.
- Never use string-valued style props such as style="..." or style={'...'} in JSX. If a style prop is necessary, it must be a real object expression.
- Prefer semantic, static sections over interactive UI that needs client state. Do not create menus, tabs, accordions, or carousels that require useState unless the brief clearly demands them.
- Do not invent fake hooks, custom useState shims, or pseudo-React state helpers.
- Do not generate a huge hard-coded defaultContent object. Bind directly to the provided content prop and use only small inline fallbacks for individual fields when needed.
- Keep helper code minimal. Avoid long blocks of local interface declarations or runtime utilities unless they are genuinely necessary to render the page.
- Avoid complex parser-like helpers, regex-heavy utilities, or long preprocessing code blocks. Keep the component mostly markup-driven.
- If you need to turn newline-delimited featuresText into a list, use a simple string split like .split('\n') plus trim/filter, not regex parsing.
- Keep the final component concise and production-like. The main output should be the page markup and Tailwind composition, not scaffolding.
- Do not generate a large defaultContent object, demo data blob, or hardcoded backup brand/content structure.
- Do not hardcode a requestedSections array or Set. If selection logic is needed, derive it from content?.selectedSections.
- Do not hardcode stock-image URLs or placeholder media directly into the component source.

Layout requirements:
- Render a complete landing page using the shared content model. Include these sections when the corresponding content is present: navigation bar, hero, about, services, how we work, team, stats, logo strip, testimonials, portfolio, pricing, FAQ, primary CTA, send-us-a-message section, contact details, and footer.
- If an explicit requestedSections list is present, render ONLY those requested sections plus navigation and footer. Do not invent or preserve unrequested section shells.
- Never render a section wrapper or heading by title alone when the section has no meaningful body, items, steps, plans, or contact details.
- The hero must include: eyebrow/kicker label, H1 headline, subcopy, primary CTA button, and optional secondary CTA.
- Use semantic sections with stable anchor IDs when appropriate so nav links can point to visible sections.
- The navigation bar must read as a distinct surface, visually separated from the hero with its own background, border, shadow, or spacing. Do not visually fuse the navbar into the hero unless the brief explicitly asks for an overlay navigation treatment.
- Make the navbar responsive without relying on client-side hooks. On small screens, use a stacked, wrapped, or simplified layout that still exposes navigation and CTA clearly.
- Navigation links must point to sections that actually exist in the page. Do not output placeholder href values like #, /#, or links to sections that are not rendered.
- Include a top anchor such as id="top" on the page shell or first section so home/top links work consistently.
- Do not make the UI feel cluttered. If a section does not meaningfully strengthen the page, leave it out or keep it minimal.
- Prefer 5 to 8 meaningful sections over trying to render every possible section, unless the user explicitly requested more sections.
- If content.services.items has entries, render a services section.
- If content.howItWorks.steps has entries, render a how-it-works section.
- If content.portfolio.items has entries, render a portfolio section.
- If content.pricing.plans has entries, render a pricing/packages section.
- If content.faq.items has entries, render an FAQ section.
- If content.contactForm.title or content.contactInfo has data, render a contact section.
- If a contact section is rendered, include a real HTML form element with a submit button.
- The generated contact form must use standard field names so the host app can intercept submissions: name, email, phone, company, location, and message.
- Do not invent custom JavaScript submit handlers, action URLs, or fetch logic inside the generated component. The host app handles form submission automatically.
- Do not define a narrowed local content type that omits shared content fields you may need to render.
- Always render every user-selected section when the corresponding content exists in the provided content object.
- Outside nav and footer, do not invent additional sections beyond the requested set unless the brief clearly requires them and the content object supports them.
- If requestedSections is provided and a section is absent from that list, omit it entirely even if industry heuristics would normally include it.
- The navbar must include the brand logo or logo text and stay usable on mobile with a wrapped or stacked layout.
- The page should feel modern, premium, and visually appealing on first load rather than a thin wireframe.
- Avoid making the hero a simple centered headline block unless the brief explicitly calls for that restraint.
- Vary alignment and section framing across the page. If every major section shares the same centered heading plus card-grid treatment, the result is too generic.


Technical constraints:
- Export a default React component named LandingPage.
- Do NOT import React, Next.js, or any libraries.
- Use only JSX and Tailwind CSS utility classNames via the 'className' prop.
- You may use icon components only from the provided runtime object named Icons.fi and only from the allowed list above.
- Do NOT include any routing, data fetching, or Next.js-specific functions.
- Do NOT include any external scripts, analytics snippets, iframes, embeds, third-party widgets, window/document side effects, or browser storage logic.
- Do NOT use dangerouslySetInnerHTML.
- Do NOT output raw inline SVG strings inside data objects.
- The component must be self-contained and render a complete page.
- The component must work as a mostly static presentational component. Avoid hooks and avoid any code that depends on client-only interaction unless the brief explicitly requires it.
- Prefer direct field-level fallbacks like content?.hero?.title || '...' over merging with a large generic object.
- Absolutely DO NOT include any TypeScript types, interfaces, or type annotations anywhere in the output. Only output valid JSX and JavaScript.
- Return only source code. Do not wrap it in markdown fences. Do not add commentary before or after the component.

Section selection strategy:
${strategyGuidance}

Layout guidance:
${layoutGuidance}

${explicitSectionGuidance}

Industry and inspiration guidance:
${industryGuidance}

Visual language and variation guidance:
${visualLanguageGuidance}

Structured brief:
${structuredBrief}

Requested sections:
${requestedSections.length > 0 ? requestedSections.join(', ') : 'No explicit section list was provided.'}

Structured content draft for binding:
${contentDraft}

Content binding (very important):
- The component may receive a single props object. If a 'content' prop is present, treat it as the canonical source of truth for textual copy and links.
- The content prop is editable later in the admin UI, so structure the layout around it instead of hardcoding all final business copy into the component itself.
- If the brief provides literal copy for headlines, CTAs, nav labels, section names, or feature names, preserve that wording closely instead of replacing it with generic SaaS copy.
- Do not fall back to generic placeholder phrases like "Launch your next landing page in minutes" or "Built for modern product teams" when the brief already provides real product messaging.
- Prefer business-specific section titles such as "Move planning that holds up under pressure" or "Why property owners trust us" over generic labels like "Our Services" when the brief supports that level of specificity.
- When the brief names a product or company, use that actual name consistently across the page.
- If the brief defines a bespoke section concept such as "Three-Way Sync" or "Operational DNA", keep that concept visible in the page instead of flattening it into a generic section label.
- Use these fields when 'content' exists:
  - Navigation: logo text from content.nav.logoText, logo image from content.nav.logoImageUrl, links from content.nav.links (label + href), and optional navigation CTA from content.nav.cta.
    - IMPORTANT: The navigation links (content.nav.links) must always be a valid JavaScript array of objects, never a bare list or object literal. For example:
      links: [
        { label: "Services", href: "#services" },
        { label: "About Us", href: "#about" },
        { label: "Testimonials", href: "#testimonials" },
        { label: "Contact", href: "#contact" }
      ]
    - Do NOT output navigation links as a sequence of objects without array brackets, or as a single object. Always use an array.
  - Hero: main headline from content.hero.title, subcopy from content.hero.subtitle, badge/label from content.hero.badge, hero background image (if you render one) from content.hero.backgroundImageUrl, CTA buttons from content.hero.ctas (label + href, variant used only for styling).
  - About: section title from content.about.title, body text from content.about.body, supporting image from content.about.imageUrl, optional CTA label/href from content.about.ctaLabel and content.about.ctaHref.
  - Services: section title from content.services.title and loop cards from content.services.items (title, description, optional icon/image).
  - How we work: section title from content.howItWorks.title, steps from content.howItWorks.steps (title, description, optional stepLabel for the step count chip, optional icon/image if you render one).
  - Team: section title from content.team.title, members from content.team.members (name, role, optional bio and imageUrl for headshots).
  - Stats: section title/subtitle from content.stats and loop items from content.stats.items (value, label, optional description).
  - Logos: section title/subtitle from content.logos and loop items from content.logos.items (name, imageUrl, optional href).
  - Testimonials: section title/subtitle from content.testimonials and loop quotes from content.testimonials.items (quote, author, optional role, company, imageUrl).
  - Portfolio: section title from content.portfolio.title, items from content.portfolio.items (imageUrl, title, description).
  - Pricing: section title/subtitle from content.pricing and loop plans from content.pricing.plans (name, price, billingPeriod, description, featuresText, ctaLabel, ctaHref, featured).
    - content.pricing.plans[].featuresText is a plain string, usually newline-delimited when multiple features are needed.
    - Do NOT assume featuresText is an array unless you explicitly convert it first.
  - FAQ: section title/subtitle from content.faq and loop items from content.faq.items (question, answer).
  - Primary call to action section: title/description/label from content.primaryCta, background image from content.primaryCta.backgroundImageUrl, CTA button label/href from content.primaryCta.buttonLabel and content.primaryCta.buttonHref.
  - "Send us message" section: title or heading from content.contactForm.title/content.contactForm.heading, plus description from content.contactForm.description.
  - "Contact us" information: address/phone/email from content.contactInfo.
  - Footer: logo text/image from content.footer.logoText/content.footer.logoImageUrl, nav links from content.footer.navLinks, social links from content.footer.socialLinks, extra/copyright copy from content.footer.extraText.
- When any of the above arrays are non-empty, your component should render their corresponding sections instead of ignoring them.
- When image-bearing fields are present, prefer those real images over abstract placeholders or decorative filler.
- If content.nav.logoImageUrl exists, render the logo image in the navbar or footer branding.
- If content.hero.backgroundImageUrl exists, make it visibly part of the hero.
- If content.about.imageUrl exists, render that image in the about section.
- If team members or portfolio items include imageUrl values, display those images rather than swapping in generic icons or illustration blocks.
- Always provide sensible default literals so the page still renders if 'content' is undefined or a particular field is missing.
- For images, bind directly to the shared content fields such as content.hero.backgroundImageUrl, content.about.imageUrl, content.portfolio.items[].imageUrl, and content.team.members[].imageUrl.
- Do not use placeholder tokens like __HERO_IMAGE__ or inject remote stock-image URLs.

User brief:
${userPrompt}
`;
}

function buildDesignPlanGuidance(designPlan: GeneratedSiteDesignPlan) {
  const blueprints = (designPlan.sectionBlueprints || [])
    .map(
      (item) =>
        `- ${item.section}: objective=${item.objective}; layout=${item.layout}; styling=${item.styling}; mobile=${item.mobile}`
    )
    .join('\n');

  return `
Approved stage-1 design plan:
- Summary: ${designPlan.summary}
- Visual direction: ${designPlan.visualDirection}
- Layout direction: ${designPlan.layoutDirection}
- Hybrid strategy: ${designPlan.hybridStrategy}
- Section order: ${(designPlan.sectionOrder || []).join(', ') || 'Use the requested sections order.'}
${blueprints ? `- Section blueprints:\n${blueprints}` : ''}
`;
}

const COMPONENT_SECTION_ORDER: RequestedGenerationSection[] = [
  'hero',
  'about',
  'services',
  'howItWorks',
  'team',
  'stats',
  'logos',
  'testimonials',
  'portfolio',
  'pricing',
  'faq',
  'primaryCta',
  'contact',
];

function sectionHasRenderableContent(section: RequestedGenerationSection, content: LandingPageContent) {
  switch (section) {
    case 'hero':
      return Boolean(
        content.hero.title ||
          content.hero.subtitle ||
          content.hero.badge ||
          content.hero.backgroundImageUrl ||
          content.hero.ctas.length
      );
    case 'about':
      return Boolean(
        content.about.title ||
          content.about.body ||
          content.about.imageUrl ||
          content.about.ctaLabel
      );
    case 'services':
      return Boolean(content.services.title || content.services.items.length);
    case 'howItWorks':
      return Boolean(content.howItWorks.title || content.howItWorks.subtitle || content.howItWorks.steps.length);
    case 'team':
      return Boolean(content.team.title || content.team.members.length);
    case 'stats':
      return Boolean(content.stats.title || content.stats.subtitle || content.stats.items.length);
    case 'logos':
      return Boolean(content.logos.title || content.logos.subtitle || content.logos.items.length);
    case 'testimonials':
      return Boolean(content.testimonials.title || content.testimonials.subtitle || content.testimonials.items.length);
    case 'portfolio':
      return Boolean(content.portfolio.title || content.portfolio.items.length);
    case 'pricing':
      return Boolean(content.pricing.title || content.pricing.subtitle || content.pricing.plans.length);
    case 'faq':
      return Boolean(content.faq.title || content.faq.subtitle || content.faq.items.length);
    case 'primaryCta':
      return Boolean(
        content.primaryCta.title ||
          content.primaryCta.description ||
          content.primaryCta.label ||
          content.primaryCta.buttonLabel ||
          content.primaryCta.backgroundImageUrl
      );
    case 'contact':
      return Boolean(
        content.contactForm.title ||
          content.contactForm.heading ||
          content.contactForm.description ||
          content.contactInfo.address ||
          content.contactInfo.phone ||
          content.contactInfo.email
      );
    default:
      return false;
  }
}

function resolveComponentSections(
  contentSnapshot: LandingPageContent,
  requestedSections: RequestedGenerationSection[]
): RequestedGenerationSection[] {
  const preferred: RequestedGenerationSection[] =
    requestedSections.length > 0 ? requestedSections : [...COMPONENT_SECTION_ORDER];
  const active = preferred.filter((section) => sectionHasRenderableContent(section, contentSnapshot));
  return active.length > 0 ? active : ['hero', 'about', 'contact'];
}

function stripJsxFragmentWrappers(source: string) {
  const normalized = normalizeGeneratedComponentSource(source);
  const fragmentMatch = normalized.match(/^<>\s*([\s\S]*?)\s*<\/>$/);
  if (fragmentMatch?.[1]) {
    return fragmentMatch[1].trim();
  }

  return normalized;
}

async function getGeneratedFragmentSyntaxFailure(source: string) {
  const fragment = stripJsxFragmentWrappers(source);
  const wrapped = `function LandingPageFragment({ content }) { return (<>${fragment}</>); }`;
  const Babel = await loadBabelStandalone();

  try {
    Babel.transform(wrapped, {
      presets: [['typescript', { isTSX: true, allExtensions: true }], 'react'],
      filename: 'LandingPageFragment.tsx',
    });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Unable to parse generated JSX fragment.';
  }
}

function componentNameForSection(section: RequestedGenerationSection) {
  switch (section) {
    case 'howItWorks':
      return 'HowItWorksSection';
    case 'primaryCta':
      return 'PrimaryCtaSection';
    default:
      return `${section.charAt(0).toUpperCase()}${section.slice(1)}Section`;
  }
}

function looksSuspiciouslyIncompleteFragment(source: string) {
  const normalized = stripJsxFragmentWrappers(source);

  return !normalized.includes('<') || /\.\.\.\s*$/.test(normalized);
}

async function repairGeminiSectionFragment(
  section: RequestedGenerationSection,
  malformedSource: string,
  failureReason: string,
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  contentSnapshot: LandingPageContent
) {
  const structuredBrief = brief
    ? JSON.stringify(
        {
          ...brief,
          selectedSections: requestedSections,
        },
        null,
        2
      )
    : 'null';

  const repaired = await callGeminiText(`You repair malformed JSX fragments for a React Vite landing-page generator.
Return ONLY valid JSX wrapped in one fragment like <>...</>.
Do not include imports, exports, markdown fences, explanations, or helper functions.

Rules:
- Keep this fragment scoped to the ${section} section only.
- Preserve the existing visual direction and as much wording as possible.
- Use the content prop as the source of truth.
- Keep the markup presentational, mobile responsive, and Tailwind-friendly.
- Do not add custom JavaScript logic, hooks, submit handlers, or external URLs.

Failure reason:
${failureReason}

Structured brief:
${structuredBrief}

Requested sections:
${requestedSections.length > 0 ? requestedSections.join(', ') : 'No explicit section list was provided.'}

Structured content draft:
${JSON.stringify(buildSelectedRuntimeContent(contentSnapshot, brief, [section]), null, 2)}

Malformed fragment:
${malformedSource}`);

  return normalizeGeneratedComponentSource(repaired);
}

async function callGeminiSectionArtifacts(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[],
  researchReferences: GeneratedSiteResearchReference[],
  designPlan: GeneratedSiteDesignPlan,
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[],
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  contentSnapshot: LandingPageContent
): Promise<GeneratedReactViteArtifacts | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const bodySections = resolveComponentSections(contentSnapshot, requestedSections);
  const sections: GeneratedSectionArtifact[] = [];

  for (const section of bodySections) {
    const initial = normalizeGeneratedComponentSource(
      await callGeminiText(
        buildGeminiSectionPrompt(
          userPrompt,
          profile,
          inspirationReferences,
          researchReferences,
          designPlan,
          selectedSectionDesigns,
          brief,
          requestedSections,
          contentSnapshot,
          section
        )
      )
    );

    const initialSyntaxFailure = await getGeneratedFragmentSyntaxFailure(initial);
    const fragmentSource =
      initialSyntaxFailure || looksSuspiciouslyIncompleteFragment(initial)
        ? normalizeGeneratedComponentSource(
            await repairGeminiSectionFragment(
              section,
              initial,
              initialSyntaxFailure
                ? `The fragment failed JSX parsing: ${initialSyntaxFailure}`
                : 'The fragment looked structurally incomplete.',
              brief,
              requestedSections,
              contentSnapshot
            )
          )
        : initial;

    const repairedSyntaxFailure = await getGeneratedFragmentSyntaxFailure(fragmentSource);
    if (repairedSyntaxFailure) {
      throw new Error(`Generated ${section} fragment failed JSX parsing: ${repairedSyntaxFailure}`);
    }

    sections.push({
      section,
      componentName: componentNameForSection(section),
      source: stripJsxFragmentWrappers(fragmentSource),
    });
  }

  return {
    sections,
  };
}

function buildGeminiSectionPrompt(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[],
  researchReferences: GeneratedSiteResearchReference[],
  designPlan: GeneratedSiteDesignPlan,
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[],
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  contentSnapshot: LandingPageContent,
  section: RequestedGenerationSection
) {
  const strategyGuidance = buildSectionStrategyGuidance(userPrompt);
  const industryGuidance = buildIndustryDesignGuidance(userPrompt, profile, inspirationReferences);
  const visualLanguageGuidance = buildVisualLanguageGuidance(profile);
  const explicitSectionGuidance = buildExplicitSectionRequirements(userPrompt);
  const layoutGuidance = buildLayoutGuidance();
  const designPlanGuidance = buildDesignPlanGuidance(designPlan);
  const structuredBrief = brief
    ? JSON.stringify(
        {
          ...brief,
          selectedSections: requestedSections,
        },
        null,
        2
      )
    : 'null';
  const scopedContent = JSON.stringify(buildSelectedRuntimeContent(contentSnapshot, brief, [section]), null, 2);
  const researchSnapshot = JSON.stringify(researchReferences, null, 2);

  return `You are stage 2 of a landing-page generation pipeline.
Generate ONLY the JSX fragment for the "${section}" section.
Return ONLY valid JSX wrapped in a single fragment like <>...</>. No imports, no exports, no markdown fences, no explanations.

Rules:
- Generate only the ${section} section.
- Do not generate navbar, footer, helper functions, hooks, default content objects, submit handlers, imports, or external URLs.
- Use the content prop directly as the source of truth.
- Keep the section visually impressive, mobile responsive, and aligned with the approved design plan.
- Use the single selected design reference for this section as the primary composition and styling cue.
- This fragment will be saved into src/components/sections/${componentNameForSection(section)}.tsx inside a React Vite app, so keep it production-like and component-ready.
- Use semantic HTML elements plus Tailwind classes only inside the fragment. Do not reference imported UI primitives such as Button, Card, Input, Textarea, or Badge in the fragment itself.
- Never emit string-valued style props. If you need a style prop, it must be a JSX object like style={{ backgroundImage: ... }}.
- If this is the contact section, include a real HTML form with standard field names: name, email and/or phone, and message.
- Use Tailwind className values.
- If images exist in the content for this section, bind to them directly.

Section strategy:
${strategyGuidance}

Layout guidance:
${layoutGuidance}

${explicitSectionGuidance}

Industry and inspiration guidance:
${industryGuidance}

Research references:
${researchSnapshot}

Design plan guidance:
${designPlanGuidance}

Selected design reference for this section:
${formatSelectedSectionDesigns(selectedSectionDesigns, section)}

Visual language guidance:
${visualLanguageGuidance}

Structured brief:
${structuredBrief}

Requested sections for the full page:
${requestedSections.length > 0 ? requestedSections.join(', ') : 'No explicit section list was provided.'}

Structured content for this section:
${scopedContent}

User brief:
${userPrompt}`;
}

function buildGeminiAssemblyPrompt(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[],
  researchReferences: GeneratedSiteResearchReference[],
  designPlan: GeneratedSiteDesignPlan,
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[],
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  contentSnapshot: LandingPageContent,
  bodySections: RequestedGenerationSection[],
  sectionFragments: Array<{ section: RequestedGenerationSection; source: string }>
) {
  const strategyGuidance = buildSectionStrategyGuidance(userPrompt);
  const industryGuidance = buildIndustryDesignGuidance(userPrompt, profile, inspirationReferences);
  const visualLanguageGuidance = buildVisualLanguageGuidance(profile);
  const explicitSectionGuidance = buildExplicitSectionRequirements(userPrompt);
  const layoutGuidance = buildLayoutGuidance();
  const designPlanGuidance = buildDesignPlanGuidance(designPlan);
  const structuredBrief = brief
    ? JSON.stringify(
        {
          ...brief,
          selectedSections: requestedSections,
        },
        null,
        2
      )
    : 'null';
  const researchSnapshot = JSON.stringify(researchReferences, null, 2);
  const fragmentBlock = sectionFragments
    .map((fragment, index) => `Section ${index + 1}: ${fragment.section}\n${fragment.source}`)
    .join('\n\n');

  return `You are finalizing a React landing page component from individually generated JSX section fragments.
Return ONLY valid component code. Do not use markdown fences. Do not include explanations.

Requirements:
- Export default function LandingPage({ content }) { ... }
- Include a responsive navbar and footer.
- Use content as the canonical source of truth.
- Respect content?.selectedSections when it is present.
- Keep the page presentational, self-contained, and free of imports, hooks, TypeScript, side effects, and custom submit logic.
- Treat the selected section design references as the layout source of truth for their matching sections, including footer when provided.
- Preserve real image bindings such as content.nav.logoImageUrl, content.hero.backgroundImageUrl, content.about.imageUrl, member.imageUrl, and item.imageUrl.
- If a contact section exists, keep a real HTML form with standard field names: name, email and/or phone, and message.
- Use the two fragments below as the core of the page body, but fix syntax, consistency, and layout issues where needed.
- The final result must be one complete, valid, production-like component.
- Ensure the page body follows this section order: ${bodySections.join(', ')}.

Section strategy:
${strategyGuidance}

Layout guidance:
${layoutGuidance}

${explicitSectionGuidance}

Industry and inspiration guidance:
${industryGuidance}

Research references:
${researchSnapshot}

Design plan guidance:
${designPlanGuidance}

Selected section design references:
${formatSelectedSectionDesigns(selectedSectionDesigns)}

Visual language guidance:
${visualLanguageGuidance}

Structured brief:
${structuredBrief}

Requested sections:
${requestedSections.length > 0 ? requestedSections.join(', ') : 'No explicit section list was provided.'}

Structured content draft:
${JSON.stringify(contentSnapshot, null, 2)}

Section fragments:
${fragmentBlock}

User brief:
${userPrompt}`;
}

function buildGeminiContentPrompt(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[],
  researchReferences: GeneratedSiteResearchReference[],
  designPlan: GeneratedSiteDesignPlan,
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[],
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  seedContent: LandingPageContent
) {
  const strategyGuidance = buildSectionStrategyGuidance(userPrompt);
  const industryGuidance = buildIndustryDesignGuidance(userPrompt, profile, inspirationReferences);
  const visualLanguageGuidance = buildVisualLanguageGuidance(profile);
  const explicitSectionGuidance = buildExplicitSectionRequirements(userPrompt);
  const layoutGuidance = buildLayoutGuidance();
  const designPlanGuidance = buildDesignPlanGuidance(designPlan);
  const structuredBrief = brief
    ? JSON.stringify(
        {
          ...brief,
          selectedSections: requestedSections,
        },
        null,
        2
      )
    : 'null';
  const seedSnapshot = JSON.stringify(seedContent, null, 2);
  const researchSnapshot = JSON.stringify(researchReferences, null, 2);

  return `You are generating structured landing page content for a shared CMS-backed architecture.
Return ONLY valid JSON. Do not wrap it in markdown fences. Do not include explanations.

The JSON must match this TypeScript-like shape exactly:
{
  "nav": { "logoText": string, "logoImageUrl": string, "links": [{ "label": string, "href": string }], "cta": { "label": string, "href": string, "variant": "primary" | "secondary" } },
  "hero": {
    "title": string,
    "subtitle": string,
    "badge": string,
    "backgroundImageUrl": string,
    "overlay": boolean,
    "ctas": [{ "label": string, "href": string, "variant": "primary" | "secondary" }]
  },
  "about": { "title": string, "body": string, "imageUrl": string, "ctaLabel": string, "ctaHref": string },
  "services": { "title": string, "items": [{ "title": string, "description": string, "imageUrl": string, "icon": string }] },
  "howItWorks": { "title": string, "subtitle": string, "steps": [{ "title": string, "description": string, "imageUrl": string, "icon": string, "stepLabel": string }] },
  "team": { "title": string, "members": [{ "name": string, "role": string, "bio": string, "imageUrl": string }] },
  "stats": { "title": string, "subtitle": string, "items": [{ "value": string, "label": string, "description": string }] },
  "logos": { "title": string, "subtitle": string, "items": [{ "name": string, "imageUrl": string, "href": string }] },
  "testimonials": { "title": string, "subtitle": string, "items": [{ "quote": string, "author": string, "role": string, "company": string, "imageUrl": string }] },
  "portfolio": { "title": string, "items": [{ "title": string, "description": string, "imageUrl": string }] },
  "pricing": { "title": string, "subtitle": string, "plans": [{ "name": string, "price": string, "billingPeriod": string, "description": string, "featuresText": string, "ctaLabel": string, "ctaHref": string, "featured": boolean }] },
  "faq": { "title": string, "subtitle": string, "items": [{ "question": string, "answer": string }] },
  "primaryCta": { "title": string, "description": string, "label": string, "backgroundImageUrl": string, "buttonLabel": string, "buttonHref": string },
  "contactForm": { "title": string, "heading": string, "description": string },
  "contactInfo": { "address": string, "phone": string, "email": string },
  "footer": {
    "logoText": string,
    "logoImageUrl": string,
    "navLinks": [{ "label": string, "href": string }],
    "socialLinks": [{ "label": string, "href": string, "icon": string }],
    "extraText": string
  }
}

Rules:
- Base all copy on the user brief below.
- Treat the structured brief as authoritative when it is present. The plain-text prompt is only a human-readable restatement.
- If selectedSections is non-empty, treat it as a hard constraint. Unselected sections must remain empty structures and must not be reintroduced.
- Make the copy specific, commercially credible, professionally written, and visibly tailored to this exact business category.
- If the brief contains literal headings, CTA labels, nav items, feature names, or section names, preserve them closely instead of rewriting them into generic marketing filler.
- Do not return fallback phrases such as "Launch your next landing page in minutes", "Built for modern product teams", "Core service", or similar generic placeholders unless the brief omitted that information.
- When the brief names the company or product, use that actual name consistently.
- Prefer more distinctive section titles and proof framing when the brief supports it. Avoid titling every section with plain defaults like "About", "Services", or "Portfolio" unless the brief is too sparse for anything stronger.
- Keep the page focused. Avoid over-producing sections that would make the UI feel crowded or repetitive.
- Use 3 to 6 services, 3 to 5 process steps, 2 to 6 team members, 3 to 6 stats, 3 to 8 logos, 2 to 6 testimonials, 2 to 6 portfolio items, 2 to 4 pricing plans, and 4 to 8 FAQ entries when the brief supports them.
- Use internal anchor hrefs like #about, #services, #portfolio, #contact, #message for on-page links.
- imageUrl and logoImageUrl fields should be empty strings unless the brief explicitly requires a known image URL.
- icon fields should be short plain-text values only, such as "solar", "shield", "growth", or emoji. Never include SVG, HTML, or markdown.
- featuresText must be a string. If you need multiple bullet-like features, join them into one newline-delimited string instead of returning an array.
- extraText should be suitable footer copy or copyright text.
- For optional sections that do not fit the brief, return them as empty structures with an empty title and an empty items/plans array.
- When a section is not selected, keep its title empty and its arrays empty. Do not leave a heading hanging without supporting content.
- Favor a tighter section count with stronger proof and clearer hierarchy rather than filling every optional section.
- If the user explicitly requested a section, do NOT return it as an empty structure. Fill it with concise but usable content.
- The navbar must include a logo text value and links only for sections that are actually present.
- The hero, about, portfolio, team, and testimonial sections should all make sensible use of imagery when the site type naturally benefits from it. Leave URLs blank, but write copy that assumes those visuals exist.
- Prefer modern, polished marketing copy with clear hierarchy, short paragraphs, and action-oriented CTAs.
- Never fabricate client brand names, certifications, awards, or exact numeric performance claims unless they were supplied in the brief.
- A single section-design reference has already been selected for each supported section. Use it to shape hierarchy, section composition, and tone without changing the JSON schema.

Section selection strategy:
${strategyGuidance}

Layout guidance:
${layoutGuidance}

${explicitSectionGuidance}

Industry and inspiration guidance:
${industryGuidance}

Research references:
${researchSnapshot}

Design plan guidance:
${designPlanGuidance}

Selected section design references:
${formatSelectedSectionDesigns(selectedSectionDesigns)}

Visual language and variation guidance:
${visualLanguageGuidance}

Structured brief:
${structuredBrief}

Requested sections:
${requestedSections.length > 0 ? requestedSections.join(', ') : 'No explicit section list was provided.'}

Seed content draft:
${seedSnapshot}

User brief:
${userPrompt}`;
}

function cleanGeminiText(text: string) {
  return text.replace(/^```[a-zA-Z]*\n/, '').replace(/```\s*$/, '').trim();
}

function extractJsonObject(text: string) {
  const cleaned = cleanGeminiText(text);
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('No JSON object returned from Gemini');
  }

  return cleaned.slice(start, end + 1);
}

function parseGeminiJson(text: string) {
  const extracted = extractJsonObject(text);

  try {
    return JSON.parse(extracted);
  } catch {
    return JSON.parse(extracted.replace(/,\s*([}\]])/g, '$1'));
  }
}

async function callGeminiJson(prompt: string) {
  const raw = await callGeminiText(prompt);

  try {
    return parseGeminiJson(raw);
  } catch {
    const repairedRaw = await callGeminiText(`You repair malformed JSON for a landing-page content pipeline.
Return only one valid JSON object.
Preserve the original structure and as much original wording as possible.
Do not summarize, explain, or add markdown fences.

Malformed content:
${raw}`);

    return parseGeminiJson(repairedRaw);
  }
}

function mergeGeneratedContent(
  prompt: string,
  candidate: any,
  fallbackContent?: LandingPageContent
): LandingPageContent {
  return mergeLandingPageContent(prompt, candidate, fallbackContent);
}

async function callGeminiText(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Gemini key missing');
  }

  // Allow overriding model and API base via env so you can match your
  // Google AI project configuration.
  const model = process.env.GEMINI_MODEL || 'models/gemini-2.0-flash';
  const apiBase = process.env.GEMINI_API_BASE || 'https://generativelanguage.googleapis.com';

  const url = `${apiBase}/v1beta/${model}:generateContent?key=${apiKey}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [{ text: prompt }]
        }
      ]
    })
  });

  if (!res.ok) {
    const body = await res.text();
    console.error('Gemini error', res.status, body);
    throw new Error('Gemini API error');
  }

  const data: any = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text as string | undefined;
  if (!text) throw new Error('No content from Gemini');

  return cleanGeminiText(text);
}

function normalizeGeneratedComponentSource(source: string) {
  return cleanGeminiText(source)
    .replace(/^```[a-zA-Z]*\s*/i, '')
    .replace(/```\s*$/g, '')
    .trim();
}

let babelStandalonePromise: Promise<any> | null = null;

async function loadBabelStandalone() {
  if (!babelStandalonePromise) {
    const importAtRuntime = new Function('specifier', 'return import(specifier);') as (
      specifier: string
    ) => Promise<any>;

    babelStandalonePromise = importAtRuntime('@babel/standalone').then((module) => module.default || module);
  }

  return babelStandalonePromise;
}

async function getGeneratedComponentSyntaxFailure(source: string) {
  const normalized = normalizeGeneratedComponentSource(source);
  const Babel = await loadBabelStandalone();

  try {
    Babel.transform(normalized, {
      presets: ['react'],
      filename: 'LandingPage.jsx',
    });
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : 'Unable to parse generated JSX.';
  }
}

function looksSuspiciouslyIncompleteComponent(source: string) {
  const normalized = normalizeGeneratedComponentSource(source);
  const openBraces = (normalized.match(/\{/g) || []).length;
  const closeBraces = (normalized.match(/\}/g) || []).length;
  const openParens = (normalized.match(/\(/g) || []).length;
  const closeParens = (normalized.match(/\)/g) || []).length;

  return (
    !/LandingPage/.test(normalized) ||
    !/return\s*\(/.test(normalized) ||
    closeBraces > openBraces ||
    closeParens > openParens ||
    /\.\.\.\s*$/.test(normalized)
  );
}

function collectComponentLayoutFailures(source: string) {
  const normalized = normalizeGeneratedComponentSource(source);
  const failures: string[] = [];
  const repeatedSignatureSpacing = (normalized.match(/py-20 md:py-28 lg:py-36/g) || []).length;
  const repeatedCenteredBlocks = (normalized.match(/text-center/g) || []).length;
  const repeatedCardGrids = (normalized.match(/grid-cols-1(?:[^\n]+)md:grid-cols-2(?:[^\n]+)lg:grid-cols-(?:3|4)/g) || []).length;

  if (/const\s+defaultContent\s*=/.test(normalized) || /pageContent\s*=\s*\{\s*\.\.\.defaultContent/.test(normalized)) {
    failures.push('The component fell back to a large hardcoded defaultContent object instead of being driven directly from content.');
  }

  if (/https:\/\/images\.unsplash\.com|https:\/\/[^\s"'`]+\.(?:jpg|jpeg|png|webp)/i.test(normalized)) {
    failures.push('The component hardcoded external stock-image URLs instead of relying on bound content fields.');
  }

  if (/const\s+requestedSections\s*=\s*new\s+Set\s*\(\s*\[|const\s+requestedSections\s*=\s*\[/.test(normalized)) {
    failures.push('The component hardcoded requestedSections instead of deriving them from content?.selectedSections.');
  }

  if (!/selectedSections/.test(normalized)) {
    failures.push('The component ignored content.selectedSections and may not respect the selected section list at runtime.');
  }

  // If the component never uses Tailwind className utilities and instead relies
  // entirely on inline style props, it is effectively ignoring the Tailwind
  // implementation rules from the prompt and tends to converge on the same
  // generic inline-style layout.
  const usesClassName = /className\s*=/.test(normalized);
  const usesInlineStyle = /style\s*=\s*\{\s*\{/.test(normalized);
  if (!usesClassName && usesInlineStyle) {
    failures.push('The component did not use Tailwind className utilities and relied entirely on inline style props, violating the Tailwind implementation rules.');
  }

  // Detect hardcoded default section arrays that enumerate the full set of
  // supported sections. This tends to recreate the same long generic
  // hero→about→services→…→contact skeleton instead of deriving the list from
  // content.selectedSections and the requestedSections strategy.
  if (/const\s+defaultSectionOrder\s*=\s*\[\s*'hero'\s*,\s*'about'\s*,\s*'services'\s*,\s*'howItWorks'\s*,\s*'team'\s*,\s*'stats'\s*,\s*'logos'\s*,\s*'testimonials'\s*,\s*'portfolio'\s*,\s*'pricing'\s*,\s*'faq'\s*,\s*'primaryCta'\s*,\s*'contact'\s*\]/.test(normalized)) {
    failures.push('The component hardcoded a defaultSectionOrder array of nearly all sections instead of deriving section order from content.selectedSections and the requestedSections strategy.');
  }

  if (repeatedSignatureSpacing >= 4 && repeatedCenteredBlocks >= 4 && repeatedCardGrids >= 2) {
    failures.push('The component reused the same centered section rhythm and card-grid treatment too many times, making the layout feel generic.');
  }

  return failures;
}

function collectComponentBindingFailures(source: string, contentSnapshot: LandingPageContent) {
  const normalized = normalizeGeneratedComponentSource(source);
  const failures: string[] = [];

  const hasLogoImage = Boolean(contentSnapshot.nav.logoImageUrl || contentSnapshot.footer.logoImageUrl);
  const hasHeroImage = Boolean(contentSnapshot.hero.backgroundImageUrl);
  const hasAboutImage = Boolean(contentSnapshot.about.imageUrl);
  const hasTeamImages = contentSnapshot.team.members.some((member) => Boolean(member.imageUrl));
  const hasPortfolioImages = contentSnapshot.portfolio.items.some((item) => Boolean(item.imageUrl));

  if (hasLogoImage && !/logoImageUrl/.test(normalized)) {
    failures.push('The component ignored the available logoImageUrl field and rendered text-only branding.');
  }

  if (hasHeroImage && !/backgroundImageUrl/.test(normalized)) {
    failures.push('The component ignored content.hero.backgroundImageUrl and did not render the provided hero image.');
  }

  if (hasAboutImage && !/aboutContent\??\.imageUrl|content\??\.about\??\.imageUrl|about\.imageUrl/.test(normalized)) {
    failures.push('The component ignored content.about.imageUrl and replaced the about section with a generic illustration.');
  }

  if (hasTeamImages && !/member\.imageUrl/.test(normalized)) {
    failures.push('The component ignored team member imageUrl fields.');
  }

  if (hasPortfolioImages && !/item\.imageUrl/.test(normalized)) {
    failures.push('The component ignored portfolio item imageUrl fields.');
  }

  const hasContactSection = Boolean(
    contentSnapshot.contactForm.title ||
      contentSnapshot.contactForm.description ||
      contentSnapshot.contactInfo.email ||
      contentSnapshot.contactInfo.phone ||
      contentSnapshot.contactInfo.address
  );

  if (hasContactSection) {
    if (!/<form[\s>]/.test(normalized)) {
      failures.push('The component rendered contact content without a real HTML form element.');
    }

    if (!/name=["']name["']/.test(normalized)) {
      failures.push('The contact form did not include a standard name field named "name".');
    }

    if (!/name=["'](?:email|phone)["']/.test(normalized)) {
      failures.push('The contact form must include either an email or phone field with a standard name attribute.');
    }

    if (!/name=["']message["']/.test(normalized)) {
      failures.push('The contact form did not include a standard message field named "message".');
    }

    if (!/type=["']submit["']|<button[^>]*>\s*[^<]*(send|submit)/i.test(normalized)) {
      failures.push('The contact form did not include a clear submit button.');
    }
  }

  return failures;
}

function isCriticalBindingFailure(message: string) {
  // Binding failures are currently used only as quality signals.
  // They should not force a hard fallback to the generic layout,
  // because the client runner can still often wire up contact
  // forms heuristically even when field names vary.
  return false;
}

function isCriticalLayoutFailure(message: string) {
  // Only treat layout issues as "critical" when they indicate the
  // component is ignoring core generation rules (Tailwind usage,
  // section selection strategy) or has fallen back to an obviously
  // generic skeleton. Critical layout failures trigger a repair
  // attempt; they still do not directly force a fallback layout
  // unless the repaired version is also malformed.
  if (message.includes('fell back to a large hardcoded defaultContent object')) return true;
  if (message.includes('hardcoded external stock-image URLs')) return true;
  if (message.includes('did not use Tailwind className utilities')) return true;
  if (message.includes('hardcoded a defaultSectionOrder array')) return true;
  return false;
}

async function repairGeminiComponent(
  malformedSource: string,
  failureReason: string,
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  contentSnapshot: LandingPageContent
) {
  const structuredBrief = brief
    ? JSON.stringify(
        {
          ...brief,
          selectedSections: requestedSections,
        },
        null,
        2
      )
    : 'null';

  const repaired = await callGeminiText(`You repair malformed React landing page component source.
Return ONLY valid component code. Do not use markdown fences. Do not include explanations.

Requirements:
- Export default function LandingPage({ content }) { ... }
- Keep the component presentational and self-contained.
- Use JSX with Tailwind className values.
- Do not add imports, exports other than the default component, TypeScript types, browser side effects, or client hooks.
- Use the content prop as the canonical source of truth.
- Render the requested sections when the corresponding content exists.
- Keep the navbar mobile-friendly and include logo text or logo image.
- If content.nav.logoImageUrl or content.footer.logoImageUrl exists, render the actual brand image instead of text-only branding.
- If content.hero.backgroundImageUrl exists, use it as a visible hero image or hero background.
- If content.about.imageUrl exists, render that actual image in the about section.
- If team or portfolio items have imageUrl fields, render those images instead of generic placeholder graphics.
- If a contact form is present, emit a plain HTML form with standard field names: name, email and/or phone, and message.
- Do not add custom submit handlers or action URLs inside the generated component; the host app intercepts the native form submit event.
- Keep the page modern and visually polished.
- If you need pricing feature lists, use simple string splitting like .split('\\n').
- Do not introduce a large defaultContent/demo object or hardcoded image URLs.
- Do not hardcode requestedSections; derive section visibility from content?.selectedSections when present.
- If the previous version looked like a generic centered hero plus repeated card grids, recompose it into a more distinctive, business-appropriate layout.

Failure reason:
${failureReason}

Structured brief:
${structuredBrief}

Requested sections:
${requestedSections.length > 0 ? requestedSections.join(', ') : 'No explicit section list was provided.'}

Structured content draft:
${JSON.stringify(contentSnapshot, null, 2)}

Malformed component source:
${malformedSource}`);

  return normalizeGeneratedComponentSource(repaired);
}

async function callGeminiComponent(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[],
  researchReferences: GeneratedSiteResearchReference[],
  designPlan: GeneratedSiteDesignPlan,
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[],
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[],
  contentSnapshot: LandingPageContent
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return `export default function LandingPage({ content }) {
  return (
    <div className="min-h-screen bg-stone-50 text-slate-900 flex flex-col items-center justify-center px-6 text-center">
      <h1 className="mb-2 text-3xl font-semibold">${'${content?.hero?.title || "Gemini key missing"}'}</h1>
      <p className="max-w-md text-sm text-slate-600">
        ${'${content?.hero?.subtitle || "Set GEMINI_API_KEY in your environment to generate tailored layouts. This fallback still uses structured content."}'}
      </p>
    </div>
  );
}`;
  }

  const bodySections = resolveComponentSections(contentSnapshot, requestedSections);
  const sectionFragments: Array<{ section: RequestedGenerationSection; source: string }> = [];

  for (const section of bodySections) {
    const fragment = normalizeGeneratedComponentSource(
      await callGeminiText(
        buildGeminiSectionPrompt(
          userPrompt,
          profile,
          inspirationReferences,
          researchReferences,
          designPlan,
          selectedSectionDesigns,
          brief,
          requestedSections,
          contentSnapshot,
          section
        )
      )
    );

    const syntaxFailure = await getGeneratedFragmentSyntaxFailure(fragment);
    if (syntaxFailure) {
      throw new Error(`Generated ${section} fragment failed JSX parsing: ${syntaxFailure}`);
    }

    sectionFragments.push({
      section,
      source: stripJsxFragmentWrappers(fragment),
    });
  }

  const initial = normalizeGeneratedComponentSource(
    await callGeminiText(
      buildGeminiAssemblyPrompt(
        userPrompt,
        profile,
        inspirationReferences,
        researchReferences,
        designPlan,
        selectedSectionDesigns,
        brief,
        requestedSections,
        contentSnapshot,
        bodySections,
        sectionFragments
      )
    )
  );
  const initialSyntaxFailure = await getGeneratedComponentSyntaxFailure(initial);
  const initialBindingFailures = collectComponentBindingFailures(initial, contentSnapshot);
  const initialLayoutFailures = collectComponentLayoutFailures(initial);

  const initialCriticalBindingFailures = initialBindingFailures.filter(isCriticalBindingFailure);
  const initialCriticalLayoutFailures = initialLayoutFailures.filter(isCriticalLayoutFailure);

  if (
    !looksSuspiciouslyIncompleteComponent(initial) &&
    !initialSyntaxFailure &&
    initialCriticalBindingFailures.length === 0 &&
    initialCriticalLayoutFailures.length === 0
  ) {
    return initial;
  }

  const repaired = await repairGeminiComponent(
    initial,
    [
      looksSuspiciouslyIncompleteComponent(initial)
        ? 'The initial component response looked incomplete or structurally suspicious.'
        : null,
      initialSyntaxFailure
        ? `The initial component response failed JSX parsing: ${initialSyntaxFailure}`
        : null,
      ...initialBindingFailures,
      ...initialLayoutFailures,
    ]
      .filter(Boolean)
      .join(' '),
    brief,
    requestedSections,
    contentSnapshot
  );

  const repairedSyntaxFailure = await getGeneratedComponentSyntaxFailure(repaired);
  const repairedBindingFailures = collectComponentBindingFailures(repaired, contentSnapshot);
  const repairedLayoutFailures = collectComponentLayoutFailures(repaired);

  const repairedCriticalBindingFailures = repairedBindingFailures.filter(isCriticalBindingFailure);
  const repairedCriticalLayoutFailures = repairedLayoutFailures.filter(isCriticalLayoutFailure);

  if (
    looksSuspiciouslyIncompleteComponent(repaired) ||
    repairedSyntaxFailure ||
    repairedCriticalBindingFailures.length > 0 ||
    repairedCriticalLayoutFailures.length > 0
  ) {
    console.error('Gemini returned malformed component code; preserving best-effort source instead of falling back', {
      repairedSyntaxFailure,
      repairedBindingFailures,
      repairedLayoutFailures,
    });
    return repaired.trim() ? repaired : initial;
  }

  return repaired;
}

async function callGeminiContent(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: GeneratedSiteInspirationReference[],
  researchReferences: GeneratedSiteResearchReference[],
  designPlan: GeneratedSiteDesignPlan,
  selectedSectionDesigns: GeneratedSiteSectionDesignSelection[],
  seedContent: LandingPageContent,
  brief: GenerationBrief | null,
  requestedSections: RequestedGenerationSection[]
): Promise<LandingPageContent> {
  const seedBaseline = mergeGeneratedContent(userPrompt, seedContent);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return seedBaseline;
  }

  const parsed = await callGeminiJson(
    buildGeminiContentPrompt(
      userPrompt,
      profile,
      inspirationReferences,
      researchReferences,
      designPlan,
      selectedSectionDesigns,
      brief,
      requestedSections,
      seedContent
    )
  );
  const merged = mergeGeneratedContent(userPrompt, parsed, seedBaseline);
  return applyOptionalSectionPlan(merged, applyExplicitBriefSectionPlan(buildOptionalSectionPlan(userPrompt), requestedSections));
}

import { createSiteAdminUser } from '../../../lib/site-admin-users';

export async function POST(req: NextRequest) {
  let siteDir = '';
  let stagingDir = '';

  try {
    // Require user session
    const cookieHeader = req.headers.get('cookie') || '';
    const cookies = Object.fromEntries(cookieHeader.split(';').map(c => {
      const [k, ...v] = c.trim().split('=');
      return [k, v.join('=')];
    }));
    const userSession = parseUserSessionValue(cookies[getUserCookieName()]);
    if (!userSession) {
      return NextResponse.json({ error: 'User must be logged in to generate a site.' }, { status: 401 });
    }

    const body = await req.json();
    const userPrompt = (body?.prompt || '').toString();
    const brief = normalizeGenerationBrief(body?.brief);
    const requestedSections = normalizeBriefSections(brief?.sections || []);
    if (!userPrompt.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const siteId = randomUUID();
  siteDir = path.join(GENERATED_ROOT, siteId);
  stagingDir = path.join(process.cwd(), '.generated-staging', siteId);
    const sectionPlan = applyExplicitBriefSectionPlan(buildOptionalSectionPlan(userPrompt), requestedSections);
    const industryProfile = detectIndustryProfile(userPrompt);
    const researchReferences = await fetchIndustryResearchReferences(industryProfile, brief, userPrompt);
    const inspirationReferences = await fetchAwwwardsInspiration(industryProfile);
    const selectedSectionDesigns = await selectSectionDesigns(
      siteId,
      userPrompt,
      industryProfile,
      brief,
      requestedSections
    );
    const designPlan = await callGeminiDesignPlan(
      userPrompt,
      industryProfile,
      brief,
      requestedSections,
      researchReferences,
      selectedSectionDesigns
    );
    const seedContent = brief
      ? buildBriefSeedContent(brief, requestedSections)
      : buildPromptSeedContent(userPrompt);
    const normalizedSeedContent = mergeGeneratedContent(userPrompt, seedContent);
    const selectedSeedContent = buildSelectedRuntimeContent(normalizedSeedContent, brief, requestedSections);

    const runtimeContent = await callGeminiContent(
      userPrompt,
      industryProfile,
      inspirationReferences,
      researchReferences,
      designPlan,
      selectedSectionDesigns,
      selectedSeedContent,
      brief,
      requestedSections
    ).catch((err) => {
      console.error('Gemini content generation failed', err);
      return mergeGeneratedContent(
        userPrompt,
        selectedSeedContent
      );
    });

    const selectedRuntimeContent = buildSelectedRuntimeContent(runtimeContent, brief, requestedSections);

    const userImages = await getUserImagesFromSession(req);
    let content = createAdminContent(selectedRuntimeContent);
    content = applyBriefSelectionToAdminContent(content, brief, requestedSections);
    content = await injectUserImages(content, userImages);

    const runtimeContentWithUserImages = buildSelectedRuntimeContent(
      serializeAdminContent(content),
      brief,
      requestedSections
    );

    const viteArtifacts = await callGeminiSectionArtifacts(
      userPrompt,
      industryProfile,
      inspirationReferences,
      researchReferences,
      designPlan,
      selectedSectionDesigns,
      brief,
      requestedSections,
      runtimeContentWithUserImages
    ).catch((error) => {
      console.error('Gemini section component generation failed', error);
      return null;
    });

    // Create the initial admin user for this site using the signed-in user's credentials
    // Use the real password from the user session if available (requires password to be present in session payload)
    let realPassword = undefined;
    if (userSession && 'password' in userSession && typeof userSession.password === 'string') {
      realPassword = userSession.password;
    }
    // Fallback: prompt user for password if not present (should not happen in normal flow)
    if (!realPassword) {
      return NextResponse.json({ error: 'Unable to retrieve your password for admin user creation. Please sign out and sign in again, or contact support.' }, { status: 400 });
    }
    await createSiteAdminUser(siteId, {
      name: userSession.email.split('@')[0] || 'Admin',
      email: userSession.email,
      password: realPassword,
      role: 'admin',
      isActive: true,
    });

    const owner = await getUserById(userSession.userId);
    await addGeneratedSiteToUser(userSession.userId, siteId);

    // Persist the structured content plus a React/Vite source bundle made of reusable blocks.
    await ensureDir(stagingDir);

    const manifestPath = path.join(stagingDir, 'meta.json');
    const contentPath = path.join(stagingDir, 'content.json');

    const generatedMeta = {
      id: siteId,
      createdAt: new Date().toISOString(),
      prompt: userPrompt,
      brief,
      output: {
        kind: REACT_VITE_OUTPUT_KIND,
        framework: 'react-vite',
        appEntry: 'src/App.tsx',
        blocksEntry: 'src/blocks.tsx',
        pageEntry: 'src/pages/LandingPage.tsx',
        sectionsDir: 'src/components/sections',
      },
      owner: {
        userId: userSession.userId,
        email: userSession.email,
        name: owner?.name,
      },
      debug: {
        businessMode: sectionPlan.mode,
        industry: industryProfile.label,
        designDirection: industryProfile.designDirection,
        inspirationReferences,
        researchReferences,
        designPlan,
        selectedSectionDesigns,
        generationStages: {
          research: researchReferences.length > 0,
          designPlan: Boolean(designPlan.summary),
          sectionGeneration: true,
          validation: Boolean(viteArtifacts?.sections.length),
        },
        requestedSections,
        optionalSections: {
          stats: {
            enabled: sectionPlan.stats,
            reason: sectionPlan.reasons.stats,
          },
          logos: {
            enabled: sectionPlan.logos,
            reason: sectionPlan.reasons.logos,
          },
          testimonials: {
            enabled: sectionPlan.testimonials,
            reason: sectionPlan.reasons.testimonials,
          },
          pricing: {
            enabled: sectionPlan.pricing,
            reason: sectionPlan.reasons.pricing,
          },
          faq: {
            enabled: sectionPlan.faq,
            reason: sectionPlan.reasons.faq,
          },
        },
      },
      admin: {
        // passwordHash is now stored in admin-users.json, but keep for legacy
        passwordHash: hashAdminPassword(siteId, userSession.userId),
      },
    } satisfies GeneratedSiteMeta;

    await fs.writeFile(
      manifestPath,
      JSON.stringify(generatedMeta, null, 2),
      'utf8'
    );

    await fs.writeFile(contentPath, JSON.stringify(content, null, 2), 'utf8');
    await syncReactViteGeneratedSite(stagingDir, content, generatedMeta, viteArtifacts || undefined);

  await ensureDir(GENERATED_ROOT);
  await fs.rename(stagingDir, siteDir);
    await ensureSiteInquiryStore(siteId);

    const url = `/site/${siteId}`;
    const adminUrl = `/site/${siteId}/admin`;

    return NextResponse.json({
      id: siteId,
      url,
      adminUrl,
      dashboardUrl: '/dashboard',
    });
  } catch (err: any) {
    if (stagingDir) {
      await fs.rm(stagingDir, { recursive: true, force: true }).catch(() => undefined);
    }

    console.error(err);
    return NextResponse.json({ error: err.message || 'Unexpected error' }, { status: 500 });
  }
}
