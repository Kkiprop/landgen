import { promises as fs } from 'fs';
import path from 'path';

import { createAdminContent, serializeAdminContent, type LandingPageContent } from './content';
import type { GeneratedSiteMeta } from './site-admin';

export const LEGACY_OUTPUT_KIND = 'legacy-single-file' as const;
export const REACT_VITE_OUTPUT_KIND = 'react-vite-blocks' as const;

type OutputKind = typeof LEGACY_OUTPUT_KIND | typeof REACT_VITE_OUTPUT_KIND;

export interface GeneratedSiteTheme {
  name: string;
  colors: {
    canvas: string;
    panel: string;
    panelAlt: string;
    ink: string;
    muted: string;
    accent: string;
    accentStrong: string;
    line: string;
    inverse: string;
    overlay: string;
  };
  typography: {
    heading: string;
    body: string;
  };
}

interface PreviewContent extends LandingPageContent {
  selectedSections: string[];
  __theme: GeneratedSiteTheme;
}

interface GeneratedFile {
  relativePath: string;
  content: string;
}

const DEFAULT_THEME: GeneratedSiteTheme = {
  name: 'Atlas',
  colors: {
    canvas: '#f4efe6',
    panel: '#fffdf8',
    panelAlt: '#ebe3d4',
    ink: '#1d1a17',
    muted: '#6d6459',
    accent: '#b65a36',
    accentStrong: '#7f3318',
    line: '#d8cbb7',
    inverse: '#fffaf2',
    overlay: 'rgba(18, 14, 10, 0.56)',
  },
  typography: {
    heading: '"Georgia", "Times New Roman", serif',
    body: '"Segoe UI", "Helvetica Neue", sans-serif',
  },
};

const THEME_PRESETS: Record<string, GeneratedSiteTheme> = {
  security: {
    name: 'Command',
    colors: {
      canvas: '#0c1117',
      panel: '#111926',
      panelAlt: '#182334',
      ink: '#eff5ff',
      muted: '#9ab0ca',
      accent: '#4dc1ff',
      accentStrong: '#0b86d6',
      line: '#223044',
      inverse: '#071018',
      overlay: 'rgba(5, 10, 18, 0.68)',
    },
    typography: {
      heading: '"Arial Narrow", "Franklin Gothic Medium", sans-serif',
      body: '"Segoe UI", "Helvetica Neue", sans-serif',
    },
  },
  moving: {
    name: 'Transit',
    colors: {
      canvas: '#f7f2ea',
      panel: '#fffdf9',
      panelAlt: '#efe3d4',
      ink: '#1f2630',
      muted: '#5d6775',
      accent: '#df6a2e',
      accentStrong: '#a94b18',
      line: '#d8c6b2',
      inverse: '#fff8f2',
      overlay: 'rgba(21, 22, 29, 0.52)',
    },
    typography: {
      heading: '"Trebuchet MS", "Gill Sans", sans-serif',
      body: '"Segoe UI", "Helvetica Neue", sans-serif',
    },
  },
  solar: {
    name: 'Helio',
    colors: {
      canvas: '#f4f6ea',
      panel: '#fbfcf5',
      panelAlt: '#e5ecd1',
      ink: '#182118',
      muted: '#64705d',
      accent: '#c58b00',
      accentStrong: '#8f6200',
      line: '#cfdbb2',
      inverse: '#fffdf0',
      overlay: 'rgba(17, 20, 10, 0.48)',
    },
    typography: {
      heading: '"Palatino Linotype", "Book Antiqua", serif',
      body: '"Segoe UI", "Helvetica Neue", sans-serif',
    },
  },
  healthcare: {
    name: 'Clinic',
    colors: {
      canvas: '#eef7f6',
      panel: '#fbffff',
      panelAlt: '#dcefed',
      ink: '#153032',
      muted: '#587476',
      accent: '#118a8e',
      accentStrong: '#0d6366',
      line: '#c6dddd',
      inverse: '#f5fffe',
      overlay: 'rgba(12, 34, 36, 0.48)',
    },
    typography: {
      heading: '"Cambria", "Georgia", serif',
      body: '"Segoe UI", "Helvetica Neue", sans-serif',
    },
  },
  finance: {
    name: 'Ledger',
    colors: {
      canvas: '#f3f3ef',
      panel: '#fffef9',
      panelAlt: '#e7e3d7',
      ink: '#17201d',
      muted: '#5b6761',
      accent: '#1f7a55',
      accentStrong: '#16583d',
      line: '#d3cec0',
      inverse: '#fbfff9',
      overlay: 'rgba(13, 18, 16, 0.52)',
    },
    typography: {
      heading: '"Garamond", "Georgia", serif',
      body: '"Segoe UI", "Helvetica Neue", sans-serif',
    },
  },
  agency: {
    name: 'Studio',
    colors: {
      canvas: '#f7efe7',
      panel: '#fffcf7',
      panelAlt: '#f1ddd0',
      ink: '#231a17',
      muted: '#70615a',
      accent: '#c34f34',
      accentStrong: '#8d331d',
      line: '#dcc9ba',
      inverse: '#fff7f2',
      overlay: 'rgba(17, 11, 10, 0.54)',
    },
    typography: {
      heading: '"Baskerville", "Georgia", serif',
      body: '"Segoe UI", "Helvetica Neue", sans-serif',
    },
  },
  general: DEFAULT_THEME,
};

const DEFAULT_SECTION_ORDER = [
  'nav',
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
  'footer',
] as const;

function normalizeSectionId(section: string) {
  if (section === 'navigation') {
    return 'nav';
  }

  if (section === 'contactForm' || section === 'contactInfo' || section === 'contact') {
    return 'contact';
  }

  return section;
}

function withTrailingNewline(value: string) {
  return value.endsWith('\n') ? value : `${value}\n`;
}

function inferIndustryKey(meta?: GeneratedSiteMeta) {
  const candidate = (meta?.debug?.industry || meta?.debug?.businessMode || '').toLowerCase();

  if (candidate.includes('security')) return 'security';
  if (candidate.includes('moving')) return 'moving';
  if (candidate.includes('solar')) return 'solar';
  if (candidate.includes('health')) return 'healthcare';
  if (candidate.includes('finance')) return 'finance';
  if (candidate.includes('agency')) return 'agency';

  return 'general';
}

export function getGeneratedSiteOutputKind(meta?: GeneratedSiteMeta): OutputKind {
  return meta?.output?.kind === REACT_VITE_OUTPUT_KIND ? REACT_VITE_OUTPUT_KIND : LEGACY_OUTPUT_KIND;
}

export function isReactViteBlockOutput(meta?: GeneratedSiteMeta) {
  return getGeneratedSiteOutputKind(meta) === REACT_VITE_OUTPUT_KIND;
}

export function buildGeneratedSiteTheme(meta: GeneratedSiteMeta | undefined, _content: LandingPageContent): GeneratedSiteTheme {
  return THEME_PRESETS[inferIndustryKey(meta)] || DEFAULT_THEME;
}

export function deriveRenderableSections(
  source: unknown,
  requestedSections: string[] = [],
  sectionOrder: string[] = []
) {
  const content = createAdminContent(source);
  const enabled = new Map<string, boolean>([
    ['nav', content.nav.enabled],
    ['hero', content.hero.enabled],
    ['about', content.about.enabled],
    ['services', content.services.enabled],
    ['howItWorks', content.howItWorks.enabled],
    ['team', content.team.enabled],
    ['stats', content.stats.enabled],
    ['logos', content.logos.enabled],
    ['testimonials', content.testimonials.enabled],
    ['portfolio', content.portfolio.enabled],
    ['pricing', content.pricing.enabled],
    ['faq', content.faq.enabled],
    ['primaryCta', content.primaryCta.enabled],
    ['contact', content.contactForm.enabled || content.contactInfo.enabled],
    ['footer', content.footer.enabled],
  ]);

  const requested = requestedSections
    .map((section) => normalizeSectionId(section))
    .filter((section): section is string => enabled.has(section));

  const orderedFromAdmin = sectionOrder
    .map((section) => normalizeSectionId(section))
    .filter((section): section is string => enabled.has(section));

  const ordered = orderedFromAdmin.length > 0
    ? orderedFromAdmin
    : requested.length > 0
      ? requested
      : [...DEFAULT_SECTION_ORDER];
  const resolved: string[] = [];

  for (const section of ordered) {
    if (!enabled.get(section) || resolved.includes(section)) {
      continue;
    }
    resolved.push(section);
  }

  if (enabled.get('nav') && !resolved.includes('nav')) {
    resolved.unshift('nav');
  }

  if (enabled.get('footer') && !resolved.includes('footer')) {
    resolved.push('footer');
  }

  return resolved;
}

export function createPreviewContent(source: unknown, meta?: GeneratedSiteMeta): PreviewContent {
  const runtimeContent = serializeAdminContent(createAdminContent(source));
  const theme = buildGeneratedSiteTheme(meta, runtimeContent);

  return {
    ...runtimeContent,
    selectedSections: deriveRenderableSections(
      source,
      meta?.debug?.requestedSections || [],
      meta?.debug?.sectionOrder || []
    ),
    __theme: theme,
  };
}

function buildBlocksModuleSource() {
  return withTrailingNewline(`import type { CSSProperties, ReactNode } from 'react';
import type { SiteContent, SiteTheme } from './site-data';

function hasText(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function toList(value: unknown) {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => hasText(item));
  }

  if (!hasText(value)) {
    return [] as string[];
  }

  return value
    .split(/\\r?\\n|\\s*[•·]\\s*|\\s*,\\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function heroStyle(content: SiteContent) {
  return content?.hero?.backgroundImageUrl
    ? {
        backgroundImage: '\\n          linear-gradient(135deg, rgba(12, 18, 27, 0.15), rgba(12, 18, 27, 0.55)),\\n          url(' + content.hero.backgroundImageUrl + ')\\n        ',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }
    : undefined;
}

function ctaStyle(variant: 'primary' | 'secondary' | 'ghost' = 'primary') {
  return 'button' + (variant === 'secondary' ? ' button-secondary' : variant === 'ghost' ? ' button-ghost' : '');
}

function sectionTone(sectionId: string) {
  if (sectionId === 'hero' || sectionId === 'primaryCta') return 'highlight';
  if (sectionId === 'services' || sectionId === 'stats' || sectionId === 'testimonials' || sectionId === 'pricing' || sectionId === 'contact') return 'muted';
  return 'base';
}

function logoNode(name: string | undefined, imageUrl: string | undefined, className = 'site-wordmark') {
  if (hasText(imageUrl)) {
    return <img src={imageUrl} alt={name || 'Brand logo'} className="site-logo-image" />;
  }

  return <span className={className}>{name || 'Brand'}</span>;
}

function renderSectionFrame(props: { id: string; title?: string; subtitle?: string; children: ReactNode }) {
  const tone = sectionTone(props.id);

  return (
    <section id={props.id} className={['site-section', 'section-' + tone].join(' ')}>
      <div className="site-container">
        {(hasText(props.title) || hasText(props.subtitle)) && (
          <div className="section-heading-block">
            {hasText(props.title) && <h2 className="section-title">{props.title}</h2>}
            {hasText(props.subtitle) && <p className="section-subtitle">{props.subtitle}</p>}
          </div>
        )}
        {props.children}
      </div>
    </section>
  );
}

export function buildThemeStyle(theme: SiteTheme): CSSProperties {
  return {
    '--site-canvas': theme.colors.canvas,
    '--site-panel': theme.colors.panel,
    '--site-panel-alt': theme.colors.panelAlt,
    '--site-ink': theme.colors.ink,
    '--site-muted': theme.colors.muted,
    '--site-accent': theme.colors.accent,
    '--site-accent-strong': theme.colors.accentStrong,
    '--site-line': theme.colors.line,
    '--site-inverse': theme.colors.inverse,
    '--site-overlay': theme.colors.overlay,
    '--site-heading-font': theme.typography.heading,
    '--site-body-font': theme.typography.body,
  } as CSSProperties;
}

export function isSectionVisible(content: SiteContent, sectionId: string) {
  switch (sectionId) {
    case 'nav':
      return Boolean(hasText(content?.nav?.logoText) || hasText(content?.nav?.logoImageUrl) || content?.nav?.links?.length);
    case 'hero':
      return Boolean(hasText(content?.hero?.title) || hasText(content?.hero?.subtitle));
    case 'about':
      return Boolean(hasText(content?.about?.title) || hasText(content?.about?.body) || hasText(content?.about?.imageUrl));
    case 'services':
      return Boolean(hasText(content?.services?.title) || content?.services?.items?.length);
    case 'howItWorks':
      return Boolean(hasText(content?.howItWorks?.title) || content?.howItWorks?.steps?.length);
    case 'team':
      return Boolean(hasText(content?.team?.title) || content?.team?.members?.length);
    case 'stats':
      return Boolean(hasText(content?.stats?.title) || content?.stats?.items?.length);
    case 'logos':
      return Boolean(hasText(content?.logos?.title) || content?.logos?.items?.length);
    case 'testimonials':
      return Boolean(hasText(content?.testimonials?.title) || content?.testimonials?.items?.length);
    case 'portfolio':
      return Boolean(hasText(content?.portfolio?.title) || content?.portfolio?.items?.length);
    case 'pricing':
      return Boolean(hasText(content?.pricing?.title) || content?.pricing?.plans?.length);
    case 'faq':
      return Boolean(hasText(content?.faq?.title) || content?.faq?.items?.length);
    case 'primaryCta':
      return Boolean(hasText(content?.primaryCta?.title) || hasText(content?.primaryCta?.description));
    case 'contact':
      return Boolean(hasText(content?.contactForm?.title) || hasText(content?.contactInfo?.email) || hasText(content?.contactInfo?.phone));
    case 'footer':
      return Boolean(hasText(content?.footer?.logoText) || hasText(content?.footer?.logoImageUrl) || content?.footer?.navLinks?.length);
    default:
      return true;
  }
}

export function NavBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return (
    <header id="top" className="site-header">
      <div className="site-container nav-row">
        <a href="#hero" className="brand-mark">
          {logoNode(content?.nav?.logoText || content?.footer?.logoText, content?.nav?.logoImageUrl || content?.footer?.logoImageUrl)}
        </a>
        <nav className="nav-links" aria-label="Primary navigation">
          {(content?.nav?.links || []).map((link: any, index: number) => (
            <a key={index} href={link?.href || '#contact'} className="nav-link">
              {link?.label || 'Section'}
            </a>
          ))}
          {content?.nav?.cta?.label && (
            <a href={content.nav.cta.href || '#contact'} className={ctaStyle(content.nav.cta.variant || 'primary')}>
              {content.nav.cta.label}
            </a>
          )}
        </nav>
      </div>
    </header>
  );
}

export function HeroBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return (
    <section id="hero" className="site-hero" style={heroStyle(content)}>
      <div className="site-container hero-shell">
        <div className="hero-card">
          {hasText(content?.hero?.badge) && <div className="site-pill">{content.hero.badge}</div>}
          {hasText(content?.hero?.title) && <h1 className="hero-title">{content.hero.title}</h1>}
          {hasText(content?.hero?.subtitle) && <p className="hero-copy">{content.hero.subtitle}</p>}
          <div className="button-row">
            {(content?.hero?.ctas || []).map((cta: any, index: number) => (
              <a key={index} href={cta?.href || '#contact'} className={ctaStyle(cta?.variant || (index === 0 ? 'primary' : 'secondary'))}>
                {cta?.label || 'Learn more'}
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function AboutBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'about',
    title: content?.about?.title,
    subtitle: undefined,
    children: (
      <div className="split-grid">
        {hasText(content?.about?.imageUrl) && (
          <div className="media-card">
            <img src={content.about.imageUrl} alt={content.about.title || 'About'} className="site-image" />
          </div>
        )}
        <div className="stack-lg">
          {hasText(content?.about?.body) && <p className="site-copy">{content.about.body}</p>}
          {hasText(content?.about?.ctaLabel) && (
            <a href={content?.about?.ctaHref || '#contact'} className={ctaStyle('ghost')}>
              {content.about.ctaLabel}
            </a>
          )}
        </div>
      </div>
    ),
  });
}

export function ServicesBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'services',
    title: content?.services?.title,
    subtitle: 'Scannable offer blocks that explain what customers get and why it matters.',
    children: (
      <div className="card-grid card-grid-3">
        {(content?.services?.items || []).map((item: any, index: number) => (
          <article key={index} className="site-card">
            <div className="site-kicker">0{index + 1}</div>
            <h3 className="card-title">{item?.title || 'Service'}</h3>
            <p className="card-copy">{item?.description || ''}</p>
          </article>
        ))}
      </div>
    ),
  });
}

export function HowItWorksBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'howItWorks',
    title: content?.howItWorks?.title,
    subtitle: content?.howItWorks?.subtitle,
    children: (
      <div className="card-grid card-grid-3">
        {(content?.howItWorks?.steps || []).map((step: any, index: number) => (
          <article key={index} className="site-card step-card">
            <div className="step-number">{step?.stepLabel || 'Step ' + (index + 1)}</div>
            <h3 className="card-title">{step?.title || 'Step'}</h3>
            <p className="card-copy">{step?.description || ''}</p>
          </article>
        ))}
      </div>
    ),
  });
}

export function TeamBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'team',
    title: content?.team?.title,
    subtitle: 'Make the team feel real with faces, roles, and short credibility notes.',
    children: (
      <div className="card-grid card-grid-3">
        {(content?.team?.members || []).map((member: any, index: number) => (
          <article key={index} className="site-card person-card">
            {hasText(member?.imageUrl) && <img src={member.imageUrl} alt={member?.name || 'Team member'} className="avatar-image" />}
            <h3 className="card-title">{member?.name || 'Team member'}</h3>
            {hasText(member?.role) && <p className="site-kicker">{member.role}</p>}
            {hasText(member?.bio) && <p className="card-copy">{member.bio}</p>}
          </article>
        ))}
      </div>
    ),
  });
}

export function StatsBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'stats',
    title: content?.stats?.title,
    subtitle: content?.stats?.subtitle,
    children: (
      <div className="stat-grid">
        {(content?.stats?.items || []).map((item: any, index: number) => (
          <article key={index} className="stat-card">
            <div className="stat-value">{item?.value || '0'}</div>
            <div className="card-title">{item?.label || 'Metric'}</div>
            {hasText(item?.description) && <p className="card-copy">{item.description}</p>}
          </article>
        ))}
      </div>
    ),
  });
}

export function LogosBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'logos',
    title: content?.logos?.title,
    subtitle: content?.logos?.subtitle,
    children: (
      <div className="logo-grid">
        {(content?.logos?.items || []).map((item: any, index: number) => (
          <a key={index} href={item?.href || '#'} className="logo-chip">
            {hasText(item?.imageUrl) ? <img src={item.imageUrl} alt={item?.name || 'Logo'} className="logo-image" /> : <span>{item?.name || 'Brand'}</span>}
          </a>
        ))}
      </div>
    ),
  });
}

export function TestimonialsBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'testimonials',
    title: content?.testimonials?.title,
    subtitle: content?.testimonials?.subtitle,
    children: (
      <div className="card-grid card-grid-2">
        {(content?.testimonials?.items || []).map((item: any, index: number) => (
          <article key={index} className="site-card testimonial-card">
            <p className="quote-mark">"</p>
            <p className="card-copy">{item?.quote || ''}</p>
            <div className="testimonial-meta">
              <strong>{item?.author || 'Customer'}</strong>
              <span>{[item?.role, item?.company].filter(Boolean).join(' · ')}</span>
            </div>
          </article>
        ))}
      </div>
    ),
  });
}

export function PortfolioBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'portfolio',
    title: content?.portfolio?.title,
    subtitle: 'Showcase proof, projects, or product moments that make the offer tangible.',
    children: (
      <div className="card-grid card-grid-3">
        {(content?.portfolio?.items || []).map((item: any, index: number) => (
          <article key={index} className="site-card media-stack">
            {hasText(item?.imageUrl) && <img src={item.imageUrl} alt={item?.title || 'Project'} className="site-image" />}
            <h3 className="card-title">{item?.title || 'Project'}</h3>
            {hasText(item?.description) && <p className="card-copy">{item.description}</p>}
          </article>
        ))}
      </div>
    ),
  });
}

export function PricingBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'pricing',
    title: content?.pricing?.title,
    subtitle: content?.pricing?.subtitle,
    children: (
      <div className="card-grid card-grid-3">
        {(content?.pricing?.plans || []).map((plan: any, index: number) => (
          <article key={index} className={['site-card', plan?.featured ? 'featured-card' : ''].join(' ')}>
            <div className="stack-sm">
              <div className="site-kicker">{plan?.name || 'Plan'}</div>
              <div className="price-line">{plan?.price || ''}{hasText(plan?.billingPeriod) ? <span>/{plan.billingPeriod}</span> : null}</div>
              {hasText(plan?.description) && <p className="card-copy">{plan.description}</p>}
            </div>
            {toList(plan?.featuresText).length > 0 && (
              <ul className="feature-list">
                {toList(plan.featuresText).map((feature, featureIndex) => (
                  <li key={featureIndex}>{feature}</li>
                ))}
              </ul>
            )}
            {hasText(plan?.ctaLabel) && <a href={plan?.ctaHref || '#contact'} className={ctaStyle(plan?.featured ? 'primary' : 'secondary')}>{plan.ctaLabel}</a>}
          </article>
        ))}
      </div>
    ),
  });
}

export function FaqBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'faq',
    title: content?.faq?.title,
    subtitle: content?.faq?.subtitle,
    children: (
      <div className="faq-list">
        {(content?.faq?.items || []).map((item: any, index: number) => (
          <details key={index} className="faq-item">
            <summary>{item?.question || 'Question'}</summary>
            <p>{item?.answer || ''}</p>
          </details>
        ))}
      </div>
    ),
  });
}

export function PrimaryCtaBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return (
    <section id="primaryCta" className="site-section section-highlight cta-band">
      <div className="site-container cta-panel">
        {hasText(content?.primaryCta?.label) && <div className="site-pill">{content.primaryCta.label}</div>}
        {hasText(content?.primaryCta?.title) && <h2 className="section-title">{content.primaryCta.title}</h2>}
        {hasText(content?.primaryCta?.description) && <p className="section-subtitle">{content.primaryCta.description}</p>}
        {hasText(content?.primaryCta?.buttonLabel) && (
          <a href={content?.primaryCta?.buttonHref || '#contact'} className={ctaStyle('primary')}>
            {content.primaryCta.buttonLabel}
          </a>
        )}
      </div>
    </section>
  );
}

export function ContactBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return renderSectionFrame({
    id: 'contact',
    title: content?.contactForm?.heading || content?.contactForm?.title,
    subtitle: content?.contactForm?.description,
    children: (
      <div className="split-grid contact-grid">
        <div className="site-card stack-sm">
          <div className="meta-line"><strong>Address</strong><span>{content?.contactInfo?.address || 'Add your address'}</span></div>
          <div className="meta-line"><strong>Phone</strong><span>{content?.contactInfo?.phone || 'Add your phone'}</span></div>
          <div className="meta-line"><strong>Email</strong><span>{content?.contactInfo?.email || 'Add your email'}</span></div>
        </div>
        <form className="site-card form-stack">
          <input type="text" name="name" placeholder="Your name" className="form-input" required />
          <input type="email" name="email" placeholder="Email" className="form-input" />
          <input type="tel" name="phone" placeholder="Phone" className="form-input" />
          <textarea name="message" rows={5} placeholder="How can we help?" className="form-input" required />
          <button type="submit" className={ctaStyle('primary')}>Send inquiry</button>
        </form>
      </div>
    ),
  });
}

export function FooterBlock({ content }: { content: SiteContent; theme: SiteTheme }) {
  return (
    <footer className="site-footer">
      <div className="site-container footer-grid">
        <div className="stack-sm">
          {logoNode(content?.footer?.logoText || content?.nav?.logoText, content?.footer?.logoImageUrl || content?.nav?.logoImageUrl, 'footer-brand')}
          {hasText(content?.footer?.extraText) && <p className="card-copy">{content.footer.extraText}</p>}
        </div>
        <div className="footer-links">
          {(content?.footer?.navLinks || []).map((link: any, index: number) => (
            <a key={index} href={link?.href || '#hero'} className="nav-link">
              {link?.label || 'Link'}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
`);
}

function buildStylesSource() {
  return withTrailingNewline(`:root {
  color-scheme: light;
}

* {
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  margin: 0;
  background: var(--site-canvas);
  color: var(--site-ink);
  font-family: var(--site-body-font);
}

a {
  color: inherit;
  text-decoration: none;
}

img {
  display: block;
  max-width: 100%;
}

.site-shell {
  min-height: 100vh;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--site-accent) 10%, transparent) 0, transparent 32%),
    linear-gradient(180deg, var(--site-canvas) 0%, color-mix(in srgb, var(--site-canvas) 88%, white) 100%);
  color: var(--site-ink);
}

.site-container {
  width: min(1120px, calc(100% - 2rem));
  margin: 0 auto;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
  backdrop-filter: blur(18px);
  background: color-mix(in srgb, var(--site-canvas) 86%, white);
  border-bottom: 1px solid var(--site-line);
}

.nav-row,
.footer-grid,
.split-grid,
.hero-shell,
.button-row,
.nav-links {
  display: flex;
  gap: 1rem;
}

.nav-row {
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0;
}

.brand-mark,
.footer-brand,
.site-wordmark {
  font-family: var(--site-heading-font);
  font-size: clamp(1.3rem, 2vw, 1.75rem);
  font-weight: 700;
  letter-spacing: -0.03em;
}

.site-logo-image {
  max-height: 44px;
  width: auto;
}

.nav-links {
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.nav-link {
  color: var(--site-muted);
  font-size: 0.95rem;
}

.site-hero {
  padding: 6rem 0 4rem;
  background-color: var(--site-panel-alt);
}

.hero-shell {
  min-height: 78vh;
  align-items: center;
}

.hero-card,
.cta-panel,
.site-card,
.media-card {
  border: 1px solid var(--site-line);
  border-radius: 28px;
  background: color-mix(in srgb, var(--site-panel) 88%, white);
  box-shadow: 0 22px 70px rgba(17, 18, 23, 0.08);
}

.hero-card {
  max-width: 700px;
  padding: clamp(2rem, 4vw, 4rem);
}

.site-pill,
.site-kicker,
.step-number {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.45rem 0.8rem;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--site-accent) 30%, var(--site-line));
  background: color-mix(in srgb, var(--site-accent) 10%, white);
  color: var(--site-accent-strong);
  font-size: 0.82rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.hero-title,
.section-title,
.card-title,
.price-line {
  font-family: var(--site-heading-font);
  letter-spacing: -0.04em;
}

.hero-title {
  margin: 1rem 0;
  font-size: clamp(2.8rem, 7vw, 5.8rem);
  line-height: 0.95;
}

.hero-copy,
.section-subtitle,
.site-copy,
.card-copy,
.testimonial-meta,
.faq-item p,
.meta-line span {
  color: var(--site-muted);
  line-height: 1.7;
  font-size: 1rem;
}

.button-row {
  flex-wrap: wrap;
  margin-top: 1.5rem;
}

.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0.9rem 1.3rem;
  border-radius: 999px;
  border: 1px solid var(--site-accent);
  background: var(--site-accent);
  color: var(--site-inverse);
  font-weight: 700;
}

.button-secondary {
  background: transparent;
  color: var(--site-ink);
  border-color: var(--site-line);
}

.button-ghost {
  background: transparent;
  color: var(--site-accent-strong);
  border-color: color-mix(in srgb, var(--site-accent) 35%, var(--site-line));
}

.site-section {
  padding: 5rem 0;
}

.section-base {
  background: transparent;
}

.section-muted {
  background: color-mix(in srgb, var(--site-panel-alt) 52%, transparent);
}

.section-highlight {
  background: linear-gradient(180deg, color-mix(in srgb, var(--site-accent) 10%, var(--site-canvas)) 0%, transparent 100%);
}

.section-heading-block {
  max-width: 760px;
  margin-bottom: 2rem;
}

.section-title {
  margin: 0;
  font-size: clamp(2rem, 4vw, 3.5rem);
}

.section-subtitle {
  margin: 0.85rem 0 0;
}

.split-grid {
  align-items: start;
  flex-wrap: wrap;
}

.split-grid > * {
  flex: 1 1 320px;
}

.site-image,
.avatar-image,
.logo-image {
  width: 100%;
  height: auto;
  border-radius: 22px;
  object-fit: cover;
}

.avatar-image {
  aspect-ratio: 4 / 4.5;
}

.site-card,
.media-card,
.cta-panel {
  padding: 1.5rem;
}

.card-grid,
.stat-grid,
.logo-grid,
.faq-list {
  display: grid;
  gap: 1.25rem;
}

.card-grid-2 {
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
}

.card-grid-3,
.stat-grid,
.logo-grid {
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
}

.stat-card,
.logo-chip,
.faq-item {
  border: 1px solid var(--site-line);
  border-radius: 22px;
  background: color-mix(in srgb, var(--site-panel) 90%, white);
  padding: 1.25rem;
}

.stat-value,
.price-line {
  font-size: clamp(2rem, 3vw, 3rem);
  line-height: 1;
  margin-bottom: 0.5rem;
}

.quote-mark {
  margin: 0;
  font-family: var(--site-heading-font);
  font-size: 4rem;
  line-height: 0.7;
  color: var(--site-accent);
}

.testimonial-meta,
.stack-sm,
.stack-lg,
.form-stack {
  display: grid;
  gap: 0.9rem;
}

.cta-band {
  padding-top: 2rem;
}

.cta-panel {
  text-align: center;
}

.contact-grid {
  align-items: stretch;
}

.meta-line {
  display: grid;
  gap: 0.25rem;
}

.form-input {
  width: 100%;
  padding: 0.95rem 1rem;
  border: 1px solid var(--site-line);
  border-radius: 18px;
  background: color-mix(in srgb, var(--site-panel) 80%, white);
  color: var(--site-ink);
  font: inherit;
}

.feature-list {
  margin: 0;
  padding-left: 1.1rem;
  color: var(--site-muted);
  display: grid;
  gap: 0.45rem;
}

.featured-card {
  border-color: color-mix(in srgb, var(--site-accent) 45%, var(--site-line));
  transform: translateY(-4px);
}

.faq-item summary {
  cursor: pointer;
  font-weight: 700;
}

.faq-item p {
  margin: 0.8rem 0 0;
}

.site-footer {
  padding: 2rem 0 3rem;
  border-top: 1px solid var(--site-line);
}

.footer-grid {
  align-items: start;
  justify-content: space-between;
  flex-wrap: wrap;
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.9rem 1.1rem;
}

@media (max-width: 720px) {
  .site-container {
    width: min(100% - 1.25rem, 1120px);
  }

  .hero-card,
  .site-card,
  .media-card,
  .cta-panel {
    border-radius: 22px;
  }

  .hero-title {
    font-size: clamp(2.4rem, 12vw, 4rem);
  }
}
`);
}

function buildSiteDataSource(previewContent: PreviewContent) {
  return withTrailingNewline(`export type SiteSectionId =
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
  | 'contact'
  | 'footer';

export interface SiteTheme {
  name: string;
  colors: {
    canvas: string;
    panel: string;
    panelAlt: string;
    ink: string;
    muted: string;
    accent: string;
    accentStrong: string;
    line: string;
    inverse: string;
    overlay: string;
  };
  typography: {
    heading: string;
    body: string;
  };
}

export type SiteContent = Record<string, any> & {
  selectedSections?: SiteSectionId[];
  __theme?: SiteTheme;
};

export const siteTheme: SiteTheme = ${JSON.stringify(previewContent.__theme, null, 2)};

export const siteContent: SiteContent = ${JSON.stringify(previewContent, null, 2)};
`);
}

function buildAppSource() {
  return withTrailingNewline(`import type { CSSProperties } from 'react';
import { buildThemeStyle, AboutBlock, ContactBlock, FaqBlock, FooterBlock, HeroBlock, HowItWorksBlock, LogosBlock, NavBlock, PortfolioBlock, PricingBlock, PrimaryCtaBlock, ServicesBlock, StatsBlock, TeamBlock, TestimonialsBlock } from './blocks';
import { siteContent, siteTheme } from './site-data';
import './styles.css';

const SECTION_COMPONENTS = {
  nav: NavBlock,
  hero: HeroBlock,
  about: AboutBlock,
  services: ServicesBlock,
  howItWorks: HowItWorksBlock,
  team: TeamBlock,
  stats: StatsBlock,
  logos: LogosBlock,
  testimonials: TestimonialsBlock,
  portfolio: PortfolioBlock,
  pricing: PricingBlock,
  faq: FaqBlock,
  primaryCta: PrimaryCtaBlock,
  contact: ContactBlock,
  footer: FooterBlock,
} as const;

export default function App() {
  const selectedSections = Array.isArray(siteContent.selectedSections) && siteContent.selectedSections.length > 0
    ? siteContent.selectedSections
    : Object.keys(SECTION_COMPONENTS);

  return (
    <div className="site-shell" style={buildThemeStyle(siteTheme) as CSSProperties}>
      {selectedSections.map((sectionId) => {
        const Block = SECTION_COMPONENTS[sectionId as keyof typeof SECTION_COMPONENTS];
        return Block ? <Block key={sectionId} content={siteContent} theme={siteTheme} /> : null;
      })}
    </div>
  );
}
`);
}

function buildMainSource() {
  return withTrailingNewline(`import ReactDOM from 'react-dom/client';
import App from './App';

ReactDOM.createRoot(document.getElementById('root')!).render(<App />);
`);
}

function buildPackageJson(siteDir: string) {
  return withTrailingNewline(JSON.stringify({
    name: `generated-site-${path.basename(siteDir)}`,
    private: true,
    version: '0.0.0',
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
      preview: 'vite preview',
    },
    dependencies: {
      react: '^18.3.1',
      'react-dom': '^18.3.1',
    },
    devDependencies: {
      '@types/react': '^18.3.12',
      '@types/react-dom': '^18.3.1',
      '@vitejs/plugin-react': '^4.3.4',
      typescript: '^5.6.3',
      vite: '^5.4.11',
    },
  }, null, 2));
}

function buildIndexHtml() {
  return withTrailingNewline(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Generated Site</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`);
}

function buildViteConfig() {
  return withTrailingNewline(`import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
});
`);
}

function buildTsConfig() {
  return withTrailingNewline(JSON.stringify({
    compilerOptions: {
      target: 'ES2020',
      useDefineForClassFields: true,
      lib: ['ES2020', 'DOM', 'DOM.Iterable'],
      allowJs: false,
      skipLibCheck: true,
      esModuleInterop: true,
      allowSyntheticDefaultImports: true,
      strict: true,
      forceConsistentCasingInFileNames: true,
      module: 'ESNext',
      moduleResolution: 'Bundler',
      resolveJsonModule: true,
      isolatedModules: true,
      noEmit: true,
      jsx: 'react-jsx',
    },
    include: ['src'],
  }, null, 2));
}

function buildGeneratedFiles(siteDir: string, previewContent: PreviewContent): GeneratedFile[] {
  return [
    { relativePath: 'package.json', content: buildPackageJson(siteDir) },
    { relativePath: 'index.html', content: buildIndexHtml() },
    { relativePath: 'tsconfig.json', content: buildTsConfig() },
    { relativePath: 'vite.config.ts', content: buildViteConfig() },
    { relativePath: path.join('src', 'main.tsx'), content: buildMainSource() },
    { relativePath: path.join('src', 'App.tsx'), content: buildAppSource() },
    { relativePath: path.join('src', 'blocks.tsx'), content: buildBlocksModuleSource() },
    { relativePath: path.join('src', 'site-data.ts'), content: buildSiteDataSource(previewContent) },
    { relativePath: path.join('src', 'styles.css'), content: buildStylesSource() },
  ];
}

export async function syncReactViteGeneratedSite(siteDir: string, source: unknown, meta: GeneratedSiteMeta) {
  const previewContent = createPreviewContent(source, meta);
  const files = buildGeneratedFiles(siteDir, previewContent);

  await Promise.all(
    files.map(async (file) => {
      const filePath = path.join(siteDir, file.relativePath);
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, file.content, 'utf8');
    })
  );
}

function buildPreviewWrapper(theme: GeneratedSiteTheme) {
  return withTrailingNewline(`const PREVIEW_THEME = ${JSON.stringify(theme, null, 2)};
const SECTION_COMPONENTS = {
  nav: NavBlock,
  hero: HeroBlock,
  about: AboutBlock,
  services: ServicesBlock,
  howItWorks: HowItWorksBlock,
  team: TeamBlock,
  stats: StatsBlock,
  logos: LogosBlock,
  testimonials: TestimonialsBlock,
  portfolio: PortfolioBlock,
  pricing: PricingBlock,
  faq: FaqBlock,
  primaryCta: PrimaryCtaBlock,
  contact: ContactBlock,
  footer: FooterBlock,
};
const PREVIEW_STYLES = ${JSON.stringify(buildStylesSource())};

function LandingPage({ content }) {
  const runtimeContent = content || {};
  const theme = runtimeContent.__theme || PREVIEW_THEME;
  const selectedSections = Array.isArray(runtimeContent.selectedSections) && runtimeContent.selectedSections.length > 0
    ? runtimeContent.selectedSections
    : Object.keys(SECTION_COMPONENTS).filter((sectionId) => isSectionVisible(runtimeContent, sectionId));

  return (
    <div className="site-shell" style={buildThemeStyle(theme)}>
      <style>{PREVIEW_STYLES}</style>
      {selectedSections.map((sectionId) => {
        const Block = SECTION_COMPONENTS[sectionId];
        return Block ? <Block key={sectionId} content={runtimeContent} theme={theme} /> : null;
      })}
    </div>
  );
}
`);
}

export function buildReactVitePreviewRuntime(blocksSource: string | undefined, source: unknown, meta: GeneratedSiteMeta) {
  const previewContent = createPreviewContent(source, meta);
  const normalizedBlocksSource = (blocksSource || buildBlocksModuleSource())
    .replace(/^import[^\n]*\n/gm, '')
    .replace(/export\s+function\s+/g, 'function ')
    .replace(/export\s+const\s+/g, 'const ')
    .trim();

  return `${normalizedBlocksSource}\n\n${buildPreviewWrapper(previewContent.__theme)}`;
}