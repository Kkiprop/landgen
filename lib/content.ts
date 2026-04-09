// --- AI Section Utilities (migrated from app/api/generate/route.ts) ---

export type BusinessMode = 'saas' | 'service-business' | 'local-business' | 'enterprise-b2b' | 'general';
export type SectionKey =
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
export type IndustryKey =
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

export interface IndustryProfile {
  key: IndustryKey;
  label: string;
  searchTerms: string[];
  designDirection: string;
  uxPriorities: string[];
  clutterGuardrails: string[];
}

export interface OptionalSectionPlan {
  mode: BusinessMode;
  stats: boolean;
  logos: boolean;
  testimonials: boolean;
  pricing: boolean;
  faq: boolean;
  reasons: Record<'stats' | 'logos' | 'testimonials' | 'pricing' | 'faq', string>;
}

function includesAny(text: string, terms: string[]) {
  return terms.some((term) => text.includes(term));
}

export function detectIndustryProfile(userPrompt: string): IndustryProfile {
  const text = userPrompt.toLowerCase();

  if (includesAny(text, ['security', 'guard', 'patrol', 'dispatch'])) {
    return {
      key: 'security',
      label: 'Security services',
      searchTerms: ['security services', 'security company'],
      designDirection: 'High-trust, operational, and authority-driven.',
      uxPriorities: ['build trust quickly', 'make conversion paths clear'],
      clutterGuardrails: ['avoid decorative filler', 'keep proof concise'],
    };
  }

  if (includesAny(text, ['moving', 'movers', 'relocation'])) {
    return {
      key: 'moving',
      label: 'Moving services',
      searchTerms: ['moving company', 'relocation service'],
      designDirection: 'Practical, reassuring, and quote-oriented.',
      uxPriorities: ['reduce booking friction', 'clarify services'],
      clutterGuardrails: ['keep process concrete', 'favor scannable copy'],
    };
  }

  if (includesAny(text, ['solar', 'energy', 'renewable'])) {
    return {
      key: 'solar',
      label: 'Solar energy',
      searchTerms: ['solar energy', 'renewable energy'],
      designDirection: 'Bright, optimistic, and savings-focused.',
      uxPriorities: ['highlight ROI', 'make consultation CTAs obvious'],
      clutterGuardrails: ['avoid crowded sections', 'keep proof direct'],
    };
  }

  return {
    key: 'general',
    label: 'General business',
    searchTerms: ['business landing page'],
    designDirection: 'Clean, modern, and conversion-focused.',
    uxPriorities: ['communicate value clearly', 'support primary CTA'],
    clutterGuardrails: ['avoid empty filler sections', 'prefer concise copy'],
  };
}

export function buildOptionalSectionPlan(userPrompt: string): OptionalSectionPlan {
  const text = userPrompt.toLowerCase();
  const mode: BusinessMode = includesAny(text, ['saas', 'software', 'platform', 'app'])
    ? 'saas'
    : includesAny(text, ['local', 'clinic', 'dentist', 'restaurant', 'moving'])
      ? 'local-business'
      : includesAny(text, ['enterprise', 'b2b', 'compliance'])
        ? 'enterprise-b2b'
        : includesAny(text, ['agency', 'service', 'consulting', 'studio'])
          ? 'service-business'
          : 'general';

  return {
    mode,
    stats: includesAny(text, ['stats', 'metrics', 'results', 'numbers']) || mode === 'saas' || mode === 'enterprise-b2b',
    logos: includesAny(text, ['logos', 'trusted by', 'partners']) || mode === 'enterprise-b2b',
    testimonials: !includesAny(text, ['no testimonials']),
    pricing: includesAny(text, ['pricing', 'plans', 'packages', 'rates']) || mode === 'saas',
    faq: includesAny(text, ['faq', 'questions']) || mode === 'local-business' || mode === 'enterprise-b2b',
    reasons: {
      stats: 'Include stats when measurable proof strengthens the page.',
      logos: 'Include logos when trust proof is valuable.',
      testimonials: 'Testimonials are useful for most conversion pages.',
      pricing: 'Pricing helps when the offer is structured into plans or packages.',
      faq: 'FAQ helps reduce objections before contact or purchase.',
    },
  };
}

export async function callGeminiContent(
  userPrompt: string,
  profile: IndustryProfile,
  inspirationReferences: any[]
): Promise<LandingPageContent> {
  void profile;
  void inspirationReferences;

  return getDefaultContent(userPrompt);
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
  icon?: string;
}

export interface HeroCta {
  label: string;
  href: string;
  variant?: 'primary' | 'secondary';
}

export interface ServiceItem {
  title: string;
  description: string;
  imageUrl?: string;
  icon?: string;
}

export interface HowItWorksStep {
  title: string;
  description: string;
  imageUrl?: string;
  icon?: string;
  stepLabel?: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio?: string;
  imageUrl?: string;
}

export interface PortfolioItem {
  title: string;
  description: string;
  imageUrl?: string;
}

export interface LogoItem {
  name: string;
  imageUrl?: string;
  href?: string;
}

export interface StatItem {
  value: string;
  label: string;
  description?: string;
}

export interface TestimonialItem {
  quote: string;
  author: string;
  role?: string;
  company?: string;
  imageUrl?: string;
}

export interface PricingPlan {
  name: string;
  price: string;
  billingPeriod?: string;
  description?: string;
  featuresText?: string;
  ctaLabel?: string;
  ctaHref?: string;
  featured?: boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface PrimaryCtaSection {
  title: string;
  description?: string;
  label?: string;
  badge?: string;
  backgroundImageUrl?: string;
  buttonLabel?: string;
  buttonHref?: string;
}

export interface ContactFormSection {
  title: string;
  heading?: string;
  description?: string;
}

export interface ContactInfoSection {
  address?: string;
  phone?: string;
  email?: string;
}

export type LogoDisplayMode = 'text' | 'image' | 'both';

export interface FooterSection {
  logoText?: string;
  logoImageUrl?: string;
  logoDisplay?: LogoDisplayMode;
  navLinks: NavLink[];
  socialLinks: SocialLink[];
  extraText?: string;
}

export interface NavSection {
  logoText?: string;
  logoImageUrl?: string;
  logoDisplay?: LogoDisplayMode;
  links: NavLink[];
  cta?: HeroCta;
}

export interface LandingPageContent {
  nav: NavSection;
  hero: {
    title: string;
    subtitle?: string;
    badge?: string;
    backgroundImageUrl?: string;
    overlay?: boolean;
    ctas: HeroCta[];
  };
  about: {
    title: string;
    body: string;
    imageUrl?: string;
    ctaLabel?: string;
    ctaHref?: string;
  };
  services: {
    title: string;
    items: ServiceItem[];
  };
  howItWorks: {
    title: string;
    subtitle?: string;
    steps: HowItWorksStep[];
  };
  team: {
    title: string;
    members: TeamMember[];
  };
  stats: {
    title: string;
    subtitle?: string;
    items: StatItem[];
  };
  logos: {
    title: string;
    subtitle?: string;
    items: LogoItem[];
  };
  testimonials: {
    title: string;
    subtitle?: string;
    items: TestimonialItem[];
  };
  portfolio: {
    title: string;
    items: PortfolioItem[];
  };
  pricing: {
    title: string;
    subtitle?: string;
    plans: PricingPlan[];
  };
  faq: {
    title: string;
    subtitle?: string;
    items: FaqItem[];
  };
  primaryCta: PrimaryCtaSection;
  contactForm: ContactFormSection;
  contactInfo: ContactInfoSection;
  footer: FooterSection;
}

export const ADMIN_SLOT_LIMITS = {
  navLinks: 6,
  heroCtas: 2,
  services: 6,
  steps: 6,
  teamMembers: 6,
  statItems: 6,
  logoItems: 8,
  testimonialItems: 6,
  portfolioItems: 6,
  pricingPlans: 4,
  faqItems: 8,
  footerNavLinks: 6,
  socialLinks: 6,
} as const;

export interface ToggleableField {
  enabled: boolean;
}

export type EditableNavLink = NavLink & ToggleableField;
export type EditableSocialLink = SocialLink & ToggleableField;
export type EditableHeroCta = HeroCta & ToggleableField;
export type EditableServiceItem = ServiceItem & ToggleableField;
export type EditableHowItWorksStep = HowItWorksStep & ToggleableField;
export type EditableTeamMember = TeamMember & ToggleableField;
export type EditableStatItem = StatItem & ToggleableField;
export type EditableLogoItem = LogoItem & ToggleableField;
export type EditableTestimonialItem = TestimonialItem & ToggleableField;
export type EditablePortfolioItem = PortfolioItem & ToggleableField;
export type EditablePricingPlan = PricingPlan & ToggleableField;
export type EditableFaqItem = FaqItem & ToggleableField;

export interface AdminLandingPageContent {
  nav: {
    enabled: boolean;
    logoText: string;
    logoImageUrl: string;
    logoDisplay: LogoDisplayMode;
    links: EditableNavLink[];
    cta: EditableHeroCta;
    prompt?: string;
  };
  hero: {
    enabled: boolean;
    title: string;
    subtitle: string;
    badge: string;
    backgroundImageUrl: string;
    overlay: boolean;
    ctas: EditableHeroCta[];
    prompt?: string;
  };
  about: {
    enabled: boolean;
    title: string;
    body: string;
    imageUrl: string;
    ctaLabel: string;
    ctaHref: string;
    prompt?: string;
  };
  services: {
    enabled: boolean;
    title: string;
    items: EditableServiceItem[];
    prompt?: string;
  };
  howItWorks: {
    enabled: boolean;
    title: string;
    subtitle: string;
    steps: EditableHowItWorksStep[];
    prompt?: string;
  };
  team: {
    enabled: boolean;
    title: string;
    members: EditableTeamMember[];
    prompt?: string;
  };
  stats: {
    enabled: boolean;
    title: string;
    subtitle: string;
    items: EditableStatItem[];
    prompt?: string;
  };
  logos: {
    enabled: boolean;
    title: string;
    subtitle: string;
    items: EditableLogoItem[];
    prompt?: string;
  };
  testimonials: {
    enabled: boolean;
    title: string;
    subtitle: string;
    items: EditableTestimonialItem[];
    prompt?: string;
  };
  portfolio: {
    enabled: boolean;
    title: string;
    items: EditablePortfolioItem[];
    prompt?: string;
  };
  pricing: {
    enabled: boolean;
    title: string;
    subtitle: string;
    plans: EditablePricingPlan[];
    prompt?: string;
  };
  faq: {
    enabled: boolean;
    title: string;
    subtitle: string;
    items: EditableFaqItem[];
    prompt?: string;
  };
  primaryCta: {
    enabled: boolean;
    title: string;
    description: string;
    label: string;
    backgroundImageUrl: string;
    buttonLabel: string;
    buttonHref: string;
    prompt?: string;
  };
  contactForm: {
    enabled: boolean;
    title: string;
    description: string;
    prompt?: string;
  };
  contactInfo: {
    enabled: boolean;
    address: string;
    phone: string;
    email: string;
    prompt?: string;
  };
  footer: {
    enabled: boolean;
    logoText: string;
    logoImageUrl: string;
    logoDisplay: LogoDisplayMode;
    navLinks: EditableNavLink[];
    socialLinks: EditableSocialLink[];
    extraText: string;
    prompt?: string;
  };
}

function hasText(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizeString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function normalizeOptionalString(value: unknown) {
  return hasText(value) ? (value as string) : undefined;
}

function normalizeLogoDisplayMode(value: unknown): LogoDisplayMode {
  return value === 'image' || value === 'both' ? value : 'text';
}

function isObject(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null;
}

function mergeTemplateDefaults<T>(base: T, override: unknown): T {
  if (override === undefined) return base;

  if (Array.isArray(base) && Array.isArray(override)) {
    return override as T;
  }

  if (isObject(base) && isObject(override)) {
    const result: Record<string, unknown> = { ...base };

    for (const [key, value] of Object.entries(override)) {
      result[key] = key in result ? mergeTemplateDefaults(result[key], value) : value;
    }

    return result as T;
  }

  return override as T;
}

function mergeArray<T>(candidate: unknown, fallback: T[]) {
  return Array.isArray(candidate) && candidate.length > 0 ? (candidate as T[]) : fallback;
}

function hasNonEmptyText(value: unknown) {
  return typeof value === 'string' && value.trim().length > 0;
}

function hasArrayItems(value: unknown) {
  return Array.isArray(value) && value.length > 0;
}

function buildAvailableAnchors(content: LandingPageContent) {
  const available = new Set<string>(['#top', '#hero']);

  if (hasNonEmptyText(content.about?.title) || hasNonEmptyText(content.about?.body) || hasNonEmptyText(content.about?.imageUrl)) {
    available.add('#about');
  }
  if (hasArrayItems(content.services?.items) || hasNonEmptyText(content.services?.title)) {
    available.add('#services');
  }
  if (hasArrayItems(content.howItWorks?.steps) || hasNonEmptyText(content.howItWorks?.title)) {
    available.add('#how-it-works');
  }
  if (hasArrayItems(content.team?.members) || hasNonEmptyText(content.team?.title)) {
    available.add('#team');
  }
  if (hasArrayItems(content.stats?.items) || hasNonEmptyText(content.stats?.title)) {
    available.add('#stats');
  }
  if (hasArrayItems(content.logos?.items) || hasNonEmptyText(content.logos?.title)) {
    available.add('#logos');
  }
  if (hasArrayItems(content.testimonials?.items) || hasNonEmptyText(content.testimonials?.title)) {
    available.add('#testimonials');
  }
  if (hasArrayItems(content.portfolio?.items) || hasNonEmptyText(content.portfolio?.title)) {
    available.add('#portfolio');
  }
  if (hasArrayItems(content.pricing?.plans) || hasNonEmptyText(content.pricing?.title)) {
    available.add('#pricing');
  }
  if (hasArrayItems(content.faq?.items) || hasNonEmptyText(content.faq?.title)) {
    available.add('#faq');
  }
  if (
    hasNonEmptyText(content.contactForm?.title) ||
    hasNonEmptyText(content.contactForm?.heading) ||
    hasNonEmptyText(content.contactForm?.description) ||
    hasNonEmptyText(content.contactInfo?.address) ||
    hasNonEmptyText(content.contactInfo?.phone) ||
    hasNonEmptyText(content.contactInfo?.email)
  ) {
    available.add('#contact');
    available.add('#message');
  }

  return available;
}

function chooseAnchorForLabel(label: string, available: Set<string>) {
  const normalized = label.toLowerCase();

  if (/(home|top)/.test(normalized)) {
    return available.has('#top') ? '#top' : '#hero';
  }
  if (/(about|story|company)/.test(normalized)) {
    return available.has('#about') ? '#about' : null;
  }
  if (/(service|feature|platform|solution|product|offering|capabilit|white-label|white label)/.test(normalized)) {
    if (available.has('#services')) return '#services';
    if (available.has('#about')) return '#about';
    return null;
  }
  if (/(process|how it works|workflow|steps)/.test(normalized)) {
    return available.has('#how-it-works') ? '#how-it-works' : null;
  }
  if (/(team|people|experts)/.test(normalized)) {
    return available.has('#team') ? '#team' : null;
  }
  if (/(stats|metrics|results|impact|numbers)/.test(normalized)) {
    return available.has('#stats') ? '#stats' : null;
  }
  if (/(logos|clients|partners|trusted|brands|customers)/.test(normalized)) {
    return available.has('#logos') ? '#logos' : null;
  }
  if (/(testimonial|review|proof|stories)/.test(normalized)) {
    return available.has('#testimonials') ? '#testimonials' : null;
  }
  if (/(portfolio|work|projects|cases|gallery)/.test(normalized)) {
    return available.has('#portfolio') ? '#portfolio' : null;
  }
  if (/(pricing|plans|packages|quote|estimate)/.test(normalized)) {
    return available.has('#pricing') ? '#pricing' : available.has('#contact') ? '#contact' : null;
  }
  if (/(faq|questions)/.test(normalized)) {
    return available.has('#faq') ? '#faq' : null;
  }
  if (/(contact|demo|trial|book|talk|get started|get a demo|get a quote|consultation)/.test(normalized)) {
    return available.has('#contact') ? '#contact' : null;
  }

  return null;
}

function normalizeLinkHref(link: NavLink, available: Set<string>) {
  const href = normalizeString(link.href).trim();

  if (!hasNonEmptyText(link.label)) return null;
  if (/^(https?:|mailto:|tel:|\/)/i.test(href)) return href;

  if (href.startsWith('#')) {
    const normalizedHash = href.toLowerCase() === '#message' ? '#contact' : href.toLowerCase();
    if (available.has(normalizedHash)) return normalizedHash;
  }

  if (!href || href === '#') {
    return chooseAnchorForLabel(link.label, available);
  }

  return chooseAnchorForLabel(link.label, available);
}

function normalizeLinkCollection(links: NavLink[], content: LandingPageContent) {
  const available = buildAvailableAnchors(content);
  const seen = new Set<string>();

  return links.reduce<NavLink[]>((next, link) => {
    const href = normalizeLinkHref(link, available);
    const label = normalizeString(link.label).trim();
    if (!label || !href) return next;

    const key = `${label.toLowerCase()}|${href}`;
    if (seen.has(key)) return next;

    seen.add(key);
    next.push({ label, href });
    return next;
  }, []);
}

function normalizeContentLinks(content: LandingPageContent): LandingPageContent {
  const navLinks = normalizeLinkCollection(content.nav.links, content);
  const footerLinks = normalizeLinkCollection(content.footer.navLinks, content);
  const navCtaHref = content.nav.cta?.href
    ? normalizeLinkHref({ label: content.nav.cta.label, href: content.nav.cta.href }, buildAvailableAnchors(content)) || content.nav.cta.href
    : content.nav.cta?.href;

  return {
    ...content,
    nav: {
      ...content.nav,
      links: navLinks.length > 0 ? navLinks : content.nav.links,
      cta: content.nav.cta
        ? {
            ...content.nav.cta,
            href: navCtaHref || content.nav.cta.href,
          }
        : undefined,
    },
    footer: {
      ...content.footer,
      navLinks: footerLinks.length > 0 ? footerLinks : content.footer.navLinks,
    },
  };
}

function itemEnabled<T extends Record<string, any>>(item: T, keys: Array<keyof T>) {
  return keys.some((key) => {
    const value = item[key];
    if (typeof value === 'boolean') {
      return value;
    }
    return hasText(value);
  });
}

function inferSectionEnabled(value: unknown, keys: string[]) {
  if (!isObject(value)) return false;
  if (typeof value.enabled === 'boolean') return value.enabled;

  return keys.some((key) => {
    const candidate = value[key];
    if (Array.isArray(candidate)) {
      return candidate.length > 0;
    }
    if (typeof candidate === 'boolean') {
      return candidate;
    }
    return hasText(candidate);
  });
}

function padToggleableArray<T extends Record<string, any>>(
  items: unknown,
  minimumSlots: number,
  createBlank: () => T,
  keys: Array<keyof T>
): Array<T & ToggleableField> {
  const source = Array.isArray(items) ? items : [];
  const normalized = source.map((item) => normalizeToggleableItem(item, createBlank, keys));

  while (normalized.length < minimumSlots) {
    normalized.push(createBlank() as T & ToggleableField);
  }

  return normalized.map((item) => {
    const blank = createBlank();
    const filtered: Record<string, unknown> = { enabled: Boolean(item.enabled) };

    for (const key of keys) {
      filtered[key as string] = item[key] ?? blank[key];
    }

    return filtered as T & ToggleableField;
  });
}

function normalizeToggleableItem<T extends Record<string, any>>(
  item: unknown,
  createBlank: () => T,
  meaningKeys: Array<keyof T>
): T & ToggleableField {
  const merged = { ...createBlank(), ...(isObject(item) ? item : {}) } as T;
  const enabled = typeof (item as ToggleableField | undefined)?.enabled === 'boolean'
    ? Boolean((item as ToggleableField).enabled)
    : itemEnabled(merged, meaningKeys);
  return { ...merged, enabled } as T & ToggleableField;
}

function stripDisabled<T extends Record<string, any>>(
  items: Array<T & ToggleableField>,
  meaningKeys: Array<keyof T>
): T[] {
  return items
    .filter((item) => item.enabled && itemEnabled(item, meaningKeys))
    .map(({ enabled, ...rest }) => rest as unknown as T);
}

export function blankNavLink(): EditableNavLink {
  return { label: '', href: '', enabled: false };
}

export function blankSocialLink(): EditableSocialLink {
  return { label: '', href: '', icon: '', enabled: false };
}

export function blankHeroCta(): EditableHeroCta {
  return { label: '', href: '', variant: 'primary', enabled: false };
}

export function blankServiceItem(): EditableServiceItem {
  return { title: '', description: '', imageUrl: '', icon: '', enabled: false };
}

export function blankStep(): EditableHowItWorksStep {
  return { title: '', description: '', imageUrl: '', icon: '', stepLabel: '', enabled: false };
}

export function blankTeamMember(): EditableTeamMember {
  return { name: '', role: '', bio: '', imageUrl: '', enabled: false };
}

export function blankStatItem(): EditableStatItem {
  return { value: '', label: '', description: '', enabled: false };
}

export function blankLogoItem(): EditableLogoItem {
  return { name: '', imageUrl: '', href: '', enabled: false };
}

export function blankTestimonialItem(): EditableTestimonialItem {
  return { quote: '', author: '', role: '', company: '', imageUrl: '', enabled: false };
}

export function blankPortfolioItem(): EditablePortfolioItem {
  return { title: '', description: '', imageUrl: '', enabled: false };
}

export function blankPricingPlan(): EditablePricingPlan {
  return {
    name: '',
    price: '',
    billingPeriod: '',
    description: '',
    featuresText: '',
    ctaLabel: '',
    ctaHref: '',
    featured: false,
    enabled: false,
  };
}

export function blankFaqItem(): EditableFaqItem {
  return { question: '', answer: '', enabled: false };
}

export function getDefaultContent(prompt: string): LandingPageContent {
  const trimmedPrompt = prompt.trim();

  const base: LandingPageContent = {
    nav: {
      logoText: 'Your Brand',
      logoImageUrl: undefined,
      logoDisplay: 'text',
      links: [
        { label: 'Home', href: '#top' },
        { label: 'About', href: '#about' },
        { label: 'Services', href: '#services' },
        { label: 'Contact', href: '#contact' },
      ],
      cta: {
        label: 'Get started',
        href: '#contact',
        variant: 'primary',
      },
    },
    hero: {
      title: 'Launch your next landing page in minutes',
      subtitle:
        trimmedPrompt.length > 0
          ? `Auto-generated from your brief: ${trimmedPrompt.slice(0, 140)}${
              trimmedPrompt.length > 140 ? '…' : ''
            }`
          : 'Use AI to design, ship, and test high-converting marketing sites without touching a line of code.',
      badge: 'AI-powered experience',
      backgroundImageUrl: undefined,
      overlay: true,
      ctas: [
        { label: 'Get started', href: '#contact', variant: 'primary' },
        { label: 'View demo', href: '#portfolio', variant: 'secondary' },
      ],
    },
    about: {
      title: 'Built for modern product teams',
      body:
        'This landing page was generated from your product brief. You can customize copy, visuals, and sections from the admin editor without touching React.',
      imageUrl: undefined,
      ctaLabel: 'Learn more',
      ctaHref: '#services',
    },
    services: {
      title: 'What you offer',
      items: [
        {
          title: 'Core service',
          description:
            'Describe your primary product or service in one or two sentences focused on outcomes.',
        },
        {
          title: 'Supporting offer',
          description:
            'Highlight a complementary service, add-on, or feature set that increases perceived value.',
        },
        {
          title: 'Premium experience',
          description:
            'Explain how working with you feels: your process, guarantees, or white-glove support.',
        },
      ],
    },
    howItWorks: {
      title: 'How it works',
      subtitle: 'Make your process feel clear and low-friction.',
      steps: [
        {
          title: 'Share your goals',
          description: 'Tell us who you serve, what you sell, and what success looks like.',
          stepLabel: 'Step 1',
        },
        {
          title: 'We design your flow',
          description: 'We turn your inputs into a tailored page structure and on-brand messaging.',
          stepLabel: 'Step 2',
        },
        {
          title: 'Launch & iterate',
          description: 'Go live quickly, then refine copy, sections, and CTAs from the admin panel.',
          stepLabel: 'Step 3',
        },
      ],
    },
    team: {
      title: 'Meet the team',
      members: [
        {
          name: 'Lead Founder',
          role: 'CEO & Product',
          bio: 'Short one-line bio about your background and why you built this.',
        },
        {
          name: 'Technical Partner',
          role: 'Engineering Lead',
          bio: 'Highlight credibility, past experience, or notable companies.',
        },
      ],
    },
    stats: {
      title: '',
      subtitle: '',
      items: [],
    },
    logos: {
      title: '',
      subtitle: '',
      items: [],
    },
    testimonials: {
      title: '',
      subtitle: '',
      items: [],
    },
    portfolio: {
      title: 'Recent work',
      items: [
        {
          title: 'Signature project',
          description: 'Summarize the outcome you delivered in one sentence.',
        },
      ],
    },
    pricing: {
      title: '',
      subtitle: '',
      plans: [],
    },
    faq: {
      title: '',
      subtitle: '',
      items: [],
    },
    primaryCta: {
      title: 'Ready to launch?',
      description: 'Turn your brief into a fully editable landing page experience.',
      label: 'Limited-time launch offer',
      buttonLabel: 'Send us a message',
      buttonHref: '#message',
    },
    contactForm: {
      title: 'Send us a message',
      heading: 'Send us a message',
      description: 'Tell us a bit about your project and we will respond quickly.',
    },
    contactInfo: {
      address: '123 Landing Street, Conversion City',
      phone: '+1 (555) 000-1234',
      email: 'hello@example.com',
    },
    footer: {
      logoText: 'Your Brand',
      logoDisplay: 'text',
      navLinks: [
        { label: 'Home', href: '#top' },
        { label: 'About', href: '#about' },
        { label: 'Services', href: '#services' },
        { label: 'Contact', href: '#contact' },
      ],
      socialLinks: [
        { label: 'Twitter', href: 'https://twitter.com' },
        { label: 'LinkedIn', href: 'https://www.linkedin.com' },
      ],
      extraText: '© ' + new Date().getFullYear() + ' Your Brand. All rights reserved.',
    },
  };

  // Previously we merged in per-template content defaults here, which
  // made many sites share the same structural skeleton. To let Gemini
  // design both content and layout per-industry and per-brief, we now
  // rely solely on this neutral base and the generated content.
  return base;
}

export function mergeLandingPageContent(
  prompt: string,
  candidate: any,
  fallbackContent?: LandingPageContent
): LandingPageContent {
  const fallback = fallbackContent || getDefaultContent(prompt);

  const merged = {
    nav: {
      ...fallback.nav,
      ...(candidate?.nav || {}),
      logoDisplay: normalizeLogoDisplayMode(candidate?.nav?.logoDisplay ?? fallback.nav.logoDisplay),
      links: mergeArray(candidate?.nav?.links, fallback.nav.links),
      cta: candidate?.nav?.cta ? { ...fallback.nav.cta, ...candidate.nav.cta } : fallback.nav.cta,
    },
    hero: {
      ...fallback.hero,
      ...(candidate?.hero || {}),
      ctas: mergeArray(candidate?.hero?.ctas, fallback.hero.ctas),
    },
    about: {
      ...fallback.about,
      ...(candidate?.about || {}),
    },
    services: {
      ...fallback.services,
      ...(candidate?.services || {}),
      items: mergeArray(candidate?.services?.items, fallback.services.items),
    },
    howItWorks: {
      ...fallback.howItWorks,
      ...(candidate?.howItWorks || {}),
      steps: mergeArray(candidate?.howItWorks?.steps, fallback.howItWorks.steps),
    },
    team: {
      ...fallback.team,
      ...(candidate?.team || {}),
      members: mergeArray(candidate?.team?.members, fallback.team.members),
    },
    stats: {
      ...fallback.stats,
      ...(candidate?.stats || {}),
      items: mergeArray(candidate?.stats?.items, fallback.stats.items),
    },
    logos: {
      ...fallback.logos,
      ...(candidate?.logos || {}),
      items: mergeArray(candidate?.logos?.items, fallback.logos.items),
    },
    testimonials: {
      ...fallback.testimonials,
      ...(candidate?.testimonials || {}),
      items: mergeArray(candidate?.testimonials?.items, fallback.testimonials.items),
    },
    portfolio: {
      ...fallback.portfolio,
      ...(candidate?.portfolio || {}),
      items: mergeArray(candidate?.portfolio?.items, fallback.portfolio.items),
    },
    pricing: {
      ...fallback.pricing,
      ...(candidate?.pricing || {}),
      plans: mergeArray(candidate?.pricing?.plans, fallback.pricing.plans),
    },
    faq: {
      ...fallback.faq,
      ...(candidate?.faq || {}),
      items: mergeArray(candidate?.faq?.items, fallback.faq.items),
    },
    primaryCta: {
      ...fallback.primaryCta,
      ...(candidate?.primaryCta || {}),
    },
    contactForm: {
      ...fallback.contactForm,
      ...(candidate?.contactForm || {}),
      title: normalizeString(candidate?.contactForm?.title ?? candidate?.contactForm?.heading ?? fallback.contactForm.title),
      heading: normalizeString(candidate?.contactForm?.heading ?? candidate?.contactForm?.title ?? fallback.contactForm.heading),
    },
    contactInfo: {
      ...fallback.contactInfo,
      ...(candidate?.contactInfo || {}),
    },
    footer: {
      ...fallback.footer,
      ...(candidate?.footer || {}),
      logoDisplay: normalizeLogoDisplayMode(candidate?.footer?.logoDisplay ?? fallback.footer.logoDisplay),
      navLinks: mergeArray(candidate?.footer?.navLinks, fallback.footer.navLinks),
      socialLinks: mergeArray(candidate?.footer?.socialLinks, fallback.footer.socialLinks),
    },
  };

  return normalizeContentLinks(merged);
}

export function createAdminContent(source: unknown): AdminLandingPageContent {
  const normalized = mergeLandingPageContent('', source);
  const raw = isObject(source) ? source : {};

  return {
    nav: {
      enabled: true,
      logoText: normalizeString(raw.nav?.logoText ?? normalized.nav.logoText),
      logoImageUrl: normalizeString(raw.nav?.logoImageUrl ?? normalized.nav.logoImageUrl),
      logoDisplay: normalizeLogoDisplayMode(raw.nav?.logoDisplay ?? normalized.nav.logoDisplay),
      links: padToggleableArray(raw.nav?.links ?? normalized.nav.links, ADMIN_SLOT_LIMITS.navLinks, blankNavLink, ['label', 'href']),
      cta: normalizeToggleableItem(raw.nav?.cta ?? normalized.nav.cta, blankHeroCta, ['label', 'href']),
    },
    hero: {
      enabled: true,
      title: normalizeString(raw.hero?.title ?? normalized.hero.title),
      subtitle: normalizeString(raw.hero?.subtitle ?? normalized.hero.subtitle),
      badge: normalizeString(raw.hero?.badge ?? normalized.hero.badge),
      backgroundImageUrl: normalizeString(raw.hero?.backgroundImageUrl ?? normalized.hero.backgroundImageUrl),
      overlay: typeof raw.hero?.overlay === 'boolean' ? raw.hero.overlay : Boolean(normalized.hero.overlay),
      ctas: padToggleableArray(raw.hero?.ctas ?? normalized.hero.ctas, ADMIN_SLOT_LIMITS.heroCtas, blankHeroCta, ['label', 'href']),
    },
    about: {
      enabled: inferSectionEnabled(raw.about, ['title', 'body', 'imageUrl', 'ctaLabel', 'ctaHref']),
      title: normalizeString(raw.about?.title ?? normalized.about.title),
      body: normalizeString(raw.about?.body ?? normalized.about.body),
      imageUrl: normalizeString(raw.about?.imageUrl ?? normalized.about.imageUrl),
      ctaLabel: normalizeString(raw.about?.ctaLabel ?? normalized.about.ctaLabel),
      ctaHref: normalizeString(raw.about?.ctaHref ?? normalized.about.ctaHref),
    },
    services: {
      enabled: inferSectionEnabled(raw.services, ['title', 'items']),
      title: normalizeString(raw.services?.title ?? normalized.services.title),
      items: padToggleableArray(raw.services?.items ?? normalized.services.items, ADMIN_SLOT_LIMITS.services, blankServiceItem, ['title', 'description', 'imageUrl', 'icon']),
    },
    howItWorks: {
      enabled: inferSectionEnabled(raw.howItWorks, ['title', 'subtitle', 'steps']),
      title: normalizeString(raw.howItWorks?.title ?? normalized.howItWorks.title),
      subtitle: normalizeString(raw.howItWorks?.subtitle ?? normalized.howItWorks.subtitle),
      steps: padToggleableArray(raw.howItWorks?.steps ?? normalized.howItWorks.steps, ADMIN_SLOT_LIMITS.steps, blankStep, ['title', 'description', 'imageUrl', 'icon', 'stepLabel']),
    },
    team: {
      enabled: inferSectionEnabled(raw.team, ['title', 'members']),
      title: normalizeString(raw.team?.title ?? normalized.team.title),
      members: padToggleableArray(raw.team?.members ?? normalized.team.members, ADMIN_SLOT_LIMITS.teamMembers, blankTeamMember, ['name', 'role', 'bio', 'imageUrl']),
    },
    stats: {
      enabled: inferSectionEnabled(raw.stats, ['title', 'subtitle', 'items']),
      title: normalizeString(raw.stats?.title ?? normalized.stats.title),
      subtitle: normalizeString(raw.stats?.subtitle ?? normalized.stats.subtitle),
      items: padToggleableArray(raw.stats?.items ?? normalized.stats.items, ADMIN_SLOT_LIMITS.statItems, blankStatItem, ['value', 'label', 'description']),
    },
    logos: {
      enabled: inferSectionEnabled(raw.logos, ['title', 'subtitle', 'items']),
      title: normalizeString(raw.logos?.title ?? normalized.logos.title),
      subtitle: normalizeString(raw.logos?.subtitle ?? normalized.logos.subtitle),
      items: padToggleableArray(raw.logos?.items ?? normalized.logos.items, ADMIN_SLOT_LIMITS.logoItems, blankLogoItem, ['name', 'imageUrl', 'href']),
    },
    testimonials: {
      enabled: inferSectionEnabled(raw.testimonials, ['title', 'subtitle', 'items']),
      title: normalizeString(raw.testimonials?.title ?? normalized.testimonials.title),
      subtitle: normalizeString(raw.testimonials?.subtitle ?? normalized.testimonials.subtitle),
      items: padToggleableArray(raw.testimonials?.items ?? normalized.testimonials.items, ADMIN_SLOT_LIMITS.testimonialItems, blankTestimonialItem, ['quote', 'author', 'role', 'company', 'imageUrl']),
    },
    portfolio: {
      enabled: inferSectionEnabled(raw.portfolio, ['title', 'items']),
      title: normalizeString(raw.portfolio?.title ?? normalized.portfolio.title),
      items: padToggleableArray(raw.portfolio?.items ?? normalized.portfolio.items, ADMIN_SLOT_LIMITS.portfolioItems, blankPortfolioItem, ['title', 'description', 'imageUrl']),
    },
    pricing: {
      enabled: inferSectionEnabled(raw.pricing, ['title', 'subtitle', 'plans']),
      title: normalizeString(raw.pricing?.title ?? normalized.pricing.title),
      subtitle: normalizeString(raw.pricing?.subtitle ?? normalized.pricing.subtitle),
      plans: padToggleableArray(raw.pricing?.plans ?? normalized.pricing.plans, ADMIN_SLOT_LIMITS.pricingPlans, blankPricingPlan, ['name', 'price', 'billingPeriod', 'description', 'featuresText', 'ctaLabel', 'ctaHref', 'featured']),
    },
    faq: {
      enabled: inferSectionEnabled(raw.faq, ['title', 'subtitle', 'items']),
      title: normalizeString(raw.faq?.title ?? normalized.faq.title),
      subtitle: normalizeString(raw.faq?.subtitle ?? normalized.faq.subtitle),
      items: padToggleableArray(raw.faq?.items ?? normalized.faq.items, ADMIN_SLOT_LIMITS.faqItems, blankFaqItem, ['question', 'answer']),
    },
    primaryCta: {
      enabled: inferSectionEnabled(raw.primaryCta, ['title', 'description', 'label', 'backgroundImageUrl', 'buttonLabel', 'buttonHref']),
      title: normalizeString(raw.primaryCta?.title ?? normalized.primaryCta.title),
      description: normalizeString(raw.primaryCta?.description ?? normalized.primaryCta.description),
      label: normalizeString(raw.primaryCta?.label ?? normalized.primaryCta.label),
      backgroundImageUrl: normalizeString(raw.primaryCta?.backgroundImageUrl ?? normalized.primaryCta.backgroundImageUrl),
      buttonLabel: normalizeString(raw.primaryCta?.buttonLabel ?? normalized.primaryCta.buttonLabel),
      buttonHref: normalizeString(raw.primaryCta?.buttonHref ?? normalized.primaryCta.buttonHref),
    },
    contactForm: {
      enabled: inferSectionEnabled(raw.contactForm, ['title', 'heading', 'description']),
      title: normalizeString(raw.contactForm?.title ?? raw.contactForm?.heading ?? normalized.contactForm.title),
      description: normalizeString(raw.contactForm?.description ?? normalized.contactForm.description),
    },
    contactInfo: {
      enabled: inferSectionEnabled(raw.contactInfo, ['address', 'phone', 'email']),
      address: normalizeString(raw.contactInfo?.address ?? normalized.contactInfo.address),
      phone: normalizeString(raw.contactInfo?.phone ?? normalized.contactInfo.phone),
      email: normalizeString(raw.contactInfo?.email ?? normalized.contactInfo.email),
    },
    footer: {
      enabled: true,
      logoText: normalizeString(raw.footer?.logoText ?? normalized.footer.logoText),
      logoImageUrl: normalizeString(raw.footer?.logoImageUrl ?? normalized.footer.logoImageUrl),
      logoDisplay: normalizeLogoDisplayMode(raw.footer?.logoDisplay ?? normalized.footer.logoDisplay),
      navLinks: padToggleableArray(raw.footer?.navLinks ?? normalized.footer.navLinks, ADMIN_SLOT_LIMITS.footerNavLinks, blankNavLink, ['label', 'href']),
      socialLinks: padToggleableArray(raw.footer?.socialLinks ?? normalized.footer.socialLinks, ADMIN_SLOT_LIMITS.socialLinks, blankSocialLink, ['label', 'href', 'icon']),
      extraText: normalizeString(raw.footer?.extraText ?? normalized.footer.extraText),
    },
  };
}

export function serializeAdminContent(content: AdminLandingPageContent): LandingPageContent {
  return {
    nav: {
      logoText: normalizeOptionalString(content.nav.logoText),
      logoImageUrl: normalizeOptionalString(content.nav.logoImageUrl),
      logoDisplay: content.nav.logoDisplay,
      links: stripDisabled(content.nav.links, ['label', 'href']),
      cta: content.nav.cta.enabled && itemEnabled(content.nav.cta, ['label', 'href'])
        ? { label: content.nav.cta.label, href: content.nav.cta.href, variant: content.nav.cta.variant }
        : undefined,
    },
    hero: {
      title: content.hero.title,
      subtitle: normalizeOptionalString(content.hero.subtitle),
      badge: normalizeOptionalString(content.hero.badge),
      backgroundImageUrl: normalizeOptionalString(content.hero.backgroundImageUrl),
      overlay: content.hero.overlay,
      ctas: stripDisabled(content.hero.ctas, ['label', 'href']),
    },
    about: content.about.enabled
      ? {
          title: content.about.title,
          body: content.about.body,
          imageUrl: normalizeOptionalString(content.about.imageUrl),
          ctaLabel: normalizeOptionalString(content.about.ctaLabel),
          ctaHref: normalizeOptionalString(content.about.ctaHref),
        }
      : { title: '', body: '' },
    services: content.services.enabled
      ? {
          title: content.services.title,
          items: stripDisabled(content.services.items, ['title', 'description', 'imageUrl', 'icon']),
        }
      : { title: '', items: [] },
    howItWorks: content.howItWorks.enabled
      ? {
          title: content.howItWorks.title,
          subtitle: normalizeOptionalString(content.howItWorks.subtitle),
          steps: stripDisabled(content.howItWorks.steps, ['title', 'description', 'imageUrl', 'icon', 'stepLabel']),
        }
      : { title: '', steps: [] },
    team: content.team.enabled
      ? {
          title: content.team.title,
          members: stripDisabled(content.team.members, ['name', 'role', 'bio', 'imageUrl']),
        }
      : { title: '', members: [] },
    stats: content.stats.enabled
      ? {
          title: content.stats.title,
          subtitle: normalizeOptionalString(content.stats.subtitle),
          items: stripDisabled(content.stats.items, ['value', 'label', 'description']),
        }
      : { title: '', items: [] },
    logos: content.logos.enabled
      ? {
          title: content.logos.title,
          subtitle: normalizeOptionalString(content.logos.subtitle),
          items: stripDisabled(content.logos.items, ['name', 'imageUrl', 'href']),
        }
      : { title: '', items: [] },
    testimonials: content.testimonials.enabled
      ? {
          title: content.testimonials.title,
          subtitle: normalizeOptionalString(content.testimonials.subtitle),
          items: stripDisabled(content.testimonials.items, ['quote', 'author', 'role', 'company', 'imageUrl']),
        }
      : { title: '', items: [] },
    portfolio: content.portfolio.enabled
      ? {
          title: content.portfolio.title,
          items: stripDisabled(content.portfolio.items, ['title', 'description', 'imageUrl']),
        }
      : { title: '', items: [] },
    pricing: content.pricing.enabled
      ? {
          title: content.pricing.title,
          subtitle: normalizeOptionalString(content.pricing.subtitle),
          plans: stripDisabled(content.pricing.plans, ['name', 'price', 'billingPeriod', 'description', 'featuresText', 'ctaLabel', 'ctaHref', 'featured']),
        }
      : { title: '', plans: [] },
    faq: content.faq.enabled
      ? {
          title: content.faq.title,
          subtitle: normalizeOptionalString(content.faq.subtitle),
          items: stripDisabled(content.faq.items, ['question', 'answer']),
        }
      : { title: '', items: [] },
    primaryCta: content.primaryCta.enabled
      ? {
          title: content.primaryCta.title,
          description: normalizeOptionalString(content.primaryCta.description),
          label: normalizeOptionalString(content.primaryCta.label),
          backgroundImageUrl: normalizeOptionalString(content.primaryCta.backgroundImageUrl),
          buttonLabel: normalizeOptionalString(content.primaryCta.buttonLabel),
          buttonHref: normalizeOptionalString(content.primaryCta.buttonHref),
        }
      : { title: '' },
    contactForm: content.contactForm.enabled
      ? {
          title: content.contactForm.title,
          heading: content.contactForm.title,
          description: normalizeOptionalString(content.contactForm.description),
        }
      : { title: '', heading: '' },
    contactInfo: content.contactInfo.enabled
      ? {
          address: normalizeOptionalString(content.contactInfo.address),
          phone: normalizeOptionalString(content.contactInfo.phone),
          email: normalizeOptionalString(content.contactInfo.email),
        }
      : {},
    footer: {
      logoText: normalizeOptionalString(content.footer.logoText),
      logoImageUrl: normalizeOptionalString(content.footer.logoImageUrl),
      logoDisplay: content.footer.logoDisplay,
      navLinks: stripDisabled(content.footer.navLinks, ['label', 'href']),
      socialLinks: stripDisabled(content.footer.socialLinks, ['label', 'href', 'icon']),
      extraText: normalizeOptionalString(content.footer.extraText),
    },
  };
}

export function toRuntimeContent(source: unknown): LandingPageContent {
  return serializeAdminContent(createAdminContent(source));
}