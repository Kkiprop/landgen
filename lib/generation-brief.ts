export interface GenerationBrief {
  businessName: string;
  websiteType: string;
  businessPurpose: string;
  targetAudience: string;
  visualStyle: string;
  // Primary brand color (legacy single-color field, kept for compatibility)
  brandColor: string;
  // Optional extended palette: secondary and accent colors for a 3-color scheme
  brandColorSecondary?: string;
  brandColorAccent?: string;
  sections: string[];
  contactEmail: string;
  phoneNumber: string;
  socialLinks: string;
  additionalNotes: string;
}

export type RequestedGenerationSection =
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
  | 'contact';

export interface GenerationSectionOption {
  label: string;
  value: string;
}

export const GENERATION_SECTION_OPTIONS: GenerationSectionOption[] = [
  { label: 'Hero', value: 'Hero' },
  { label: 'About', value: 'About' },
  { label: 'Services', value: 'Services' },
  { label: 'How it works', value: 'How it works' },
  { label: 'Team', value: 'Team' },
  { label: 'Stats', value: 'Stats' },
  { label: 'Logo strip', value: 'Logo strip' },
  { label: 'Testimonials', value: 'Testimonials' },
  { label: 'Portfolio', value: 'Portfolio' },
  { label: 'Pricing', value: 'Pricing' },
  { label: 'FAQ', value: 'FAQ' },
  { label: 'Call to action', value: 'Call to action' },
  { label: 'Contact form', value: 'Contact form' },
  { label: 'Contact info', value: 'Contact info' },
];

const SECTION_ALIASES: Record<string, RequestedGenerationSection> = {
  hero: 'hero',
  about: 'about',
  services: 'services',
  'how it works': 'howItWorks',
  'how we work': 'howItWorks',
  process: 'howItWorks',
  team: 'team',
  stats: 'stats',
  statistics: 'stats',
  logos: 'logos',
  'logo strip': 'logos',
  testimonials: 'testimonials',
  portfolio: 'portfolio',
  pricing: 'pricing',
  faq: 'faq',
  'call to action': 'primaryCta',
  cta: 'primaryCta',
  'contact form': 'contact',
  'contact info': 'contact',
  contact: 'contact',
  'location / map': 'contact',
};

function normalizeText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeGenerationBrief(input: unknown): GenerationBrief | null {
  if (!input || typeof input !== 'object') return null;

  const raw = input as Record<string, unknown>;

  return {
    businessName: normalizeText(raw.businessName),
    websiteType: normalizeText(raw.websiteType),
    businessPurpose: normalizeText(raw.businessPurpose),
    targetAudience: normalizeText(raw.targetAudience),
    visualStyle: normalizeText(raw.visualStyle),
    brandColor: normalizeText(raw.brandColor),
    brandColorSecondary: normalizeText(raw.brandColorSecondary),
    brandColorAccent: normalizeText(raw.brandColorAccent),
    sections: Array.isArray(raw.sections) ? raw.sections.map(normalizeText).filter(Boolean) : [],
    contactEmail: normalizeText(raw.contactEmail),
    phoneNumber: normalizeText(raw.phoneNumber),
    socialLinks: normalizeText(raw.socialLinks),
    additionalNotes: normalizeText(raw.additionalNotes),
  };
}

export function normalizeBriefSections(sections: string[]): RequestedGenerationSection[] {
  const seen = new Set<RequestedGenerationSection>();
  const normalized: RequestedGenerationSection[] = [];

  for (const section of sections) {
    const key = SECTION_ALIASES[section.trim().toLowerCase()];
    if (!key || seen.has(key)) continue;
    seen.add(key);
    normalized.push(key);
  }

  return normalized;
}