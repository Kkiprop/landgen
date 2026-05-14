'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as Babel from '@babel/standalone';

declare global {
  interface Window {
    Icons: typeof Icons;
  }
}

interface Props {
  code: string;
  siteId: string;
  content?: any;
}

type RuntimeLandingPage = React.ComponentType<{ content?: any }>;

type IconProps = React.SVGProps<SVGSVGElement>;

function BaseIcon({ children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

function FiArrowRight(props: IconProps) {
  return <BaseIcon {...props}><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></BaseIcon>;
}

function FiAward(props: IconProps) {
  return <BaseIcon {...props}><circle cx="12" cy="8" r="7" /><path d="m8.2 13.8-1.7 7 5.5-3.3 5.5 3.3-1.7-7" /></BaseIcon>;
}

function FiBarChart2(props: IconProps) {
  return <BaseIcon {...props}><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></BaseIcon>;
}

function FiBriefcase(props: IconProps) {
  return <BaseIcon {...props}><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" /></BaseIcon>;
}

function FiCheckCircle(props: IconProps) {
  return <BaseIcon {...props}><circle cx="12" cy="12" r="10" /><path d="m9 12 2 2 4-4" /></BaseIcon>;
}

function FiChevronDown(props: IconProps) {
  return <BaseIcon {...props}><path d="m6 9 6 6 6-6" /></BaseIcon>;
}

function FiChevronRight(props: IconProps) {
  return <BaseIcon {...props}><path d="m9 6 6 6-6 6" /></BaseIcon>;
}

function FiClock(props: IconProps) {
  return <BaseIcon {...props}><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></BaseIcon>;
}

function FiGlobe(props: IconProps) {
  return <BaseIcon {...props}><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z" /></BaseIcon>;
}

function FiLayers(props: IconProps) {
  return <BaseIcon {...props}><path d="m12 2 10 5-10 5L2 7l10-5Z" /><path d="m2 12 10 5 10-5" /><path d="m2 17 10 5 10-5" /></BaseIcon>;
}

function FiMail(props: IconProps) {
  return <BaseIcon {...props}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></BaseIcon>;
}

function FiMapPin(props: IconProps) {
  return <BaseIcon {...props}><path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 1 1 18 0Z" /><circle cx="12" cy="10" r="3" /></BaseIcon>;
}

function FiPhone(props: IconProps) {
  return <BaseIcon {...props}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72l.34 2.71a2 2 0 0 1-.57 1.73L7.1 9.91a16 16 0 0 0 7 7l1.75-1.78a2 2 0 0 1 1.73-.57l2.71.34A2 2 0 0 1 22 16.92Z" /></BaseIcon>;
}

function FiPlay(props: IconProps) {
  return <BaseIcon {...props}><polygon points="5 3 19 12 5 21 5 3" /></BaseIcon>;
}

function FiShield(props: IconProps) {
  return <BaseIcon {...props}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" /></BaseIcon>;
}

function FiStar(props: IconProps) {
  return <BaseIcon {...props}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></BaseIcon>;
}

function FiSun(props: IconProps) {
  return <BaseIcon {...props}><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></BaseIcon>;
}

function FiTrendingUp(props: IconProps) {
  return <BaseIcon {...props}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></BaseIcon>;
}

function FiUsers(props: IconProps) {
  return <BaseIcon {...props}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></BaseIcon>;
}

function FiZap(props: IconProps) {
  return <BaseIcon {...props}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></BaseIcon>;
}

const Icons = {
  fi: {
    FiArrowRight,
    FiAward,
    FiBarChart2,
    FiBriefcase,
    FiCheckCircle,
    FiChevronDown,
    FiChevronRight,
    FiClock,
    FiGlobe,
    FiLayers,
    FiMail,
    FiMapPin,
    FiPhone,
    FiPlay,
    FiShield,
    FiStar,
    FiSun,
    FiTrendingUp,
    FiUsers,
    FiZap,
  },
};

if (typeof window !== 'undefined') {
  window.Icons = Icons;
}

function normalizeFeatureList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }

  if (typeof value === 'string') {
    return value
      .split(/\r?\n|\s*[•·]\s*|\s*,\s*/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function normalizeFormValue(value: FormDataEntryValue | null) {
  return typeof value === 'string' ? value.trim() : '';
}

function stripInvalidStyleProps(source: string) {
  return source
    .replace(/\sstyle\s*=\s*"[^"]*"/g, '')
    .replace(/\sstyle\s*=\s*'[^']*'/g, '')
    .replace(/\sstyle\s*=\s*\{\s*"[^"]*"\s*\}/g, '')
    .replace(/\sstyle\s*=\s*\{\s*'[^']*'\s*\}/g, '');
}

function applyLogoDisplayMode(content: any) {
  if (!content || typeof content !== 'object') {
    return content;
  }

  const nextContent = { ...content };

  if (content.nav && typeof content.nav === 'object') {
    const mode = content.nav.logoDisplay;
    nextContent.nav = {
      ...content.nav,
      logoText: mode === 'image' ? '' : content.nav.logoText,
      logoImageUrl: mode === 'text' ? '' : content.nav.logoImageUrl,
    };
  }

  if (content.footer && typeof content.footer === 'object') {
    const mode = content.footer.logoDisplay;
    nextContent.footer = {
      ...content.footer,
      logoText: mode === 'image' ? '' : content.footer.logoText,
      logoImageUrl: mode === 'text' ? '' : content.footer.logoImageUrl,
    };
  }

  return nextContent;
}

function firstFilledValue(formData: FormData, names: string[]) {
  for (const name of names) {
    const value = normalizeFormValue(formData.get(name));
    if (value) return value;
  }

  return '';
}

function getFormFieldTokens(form: HTMLFormElement) {
  return Array.from(form.elements)
    .flatMap((element) => {
      if (
        element instanceof HTMLInputElement ||
        element instanceof HTMLTextAreaElement ||
        element instanceof HTMLSelectElement
      ) {
        return [
          element.name,
          element.id,
          element.getAttribute('placeholder') || '',
          element.getAttribute('autocomplete') || '',
        ];
      }

      return [];
    })
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
}

function buildInquiryPayload(formData: FormData, sourcePath: string) {
  const firstName = firstFilledValue(formData, ['first-name', 'firstName', 'given-name', 'given_name', 'firstname']);
  const lastName = firstFilledValue(formData, ['last-name', 'lastName', 'family-name', 'family_name', 'lastname']);
  const combinedName = [firstName, lastName].filter(Boolean).join(' ').trim();
  const name = firstFilledValue(formData, ['name', 'fullName', 'full_name', 'full-name', 'fullname', 'contactName', 'contact_name']) || combinedName;
  const email = firstFilledValue(formData, ['email', 'emailAddress', 'email_address', 'email-address']);
  const phone = firstFilledValue(formData, ['phone', 'phoneNumber', 'phone_number', 'phone-number', 'mobile', 'telephone', 'tel']);
  const company = firstFilledValue(formData, ['company', 'organization', 'business']);
  const location = firstFilledValue(formData, ['location', 'city', 'address']);
  const message = firstFilledValue(formData, ['message', 'details', 'projectDetails', 'project_details', 'comments', 'comment', 'inquiry', 'enquiry', 'description']);

  if (!name && !email && !phone && !message) {
    return null;
  }

  const consumedKeys = new Set([
    'name',
    'fullName',
    'full_name',
    'first-name',
    'firstName',
    'given-name',
    'given_name',
    'last-name',
    'lastName',
    'family-name',
    'family_name',
    'email',
    'emailAddress',
    'email_address',
    'phone',
    'phoneNumber',
    'phone_number',
    'phone-number',
    'mobile',
    'telephone',
    'tel',
    'company',
    'organization',
    'business',
    'location',
    'city',
    'address',
    'message',
    'details',
    'projectDetails',
    'project_details',
    'comments',
    'comment',
    'inquiry',
    'enquiry',
    'description',
  ]);

  const extraFields: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (consumedKeys.has(key)) continue;
    const normalized = normalizeFormValue(value);
    if (normalized) {
      extraFields[key] = normalized;
    }
  }

  return {
    name,
    email,
    phone,
    company,
    location,
    message,
    sourcePath,
    extraFields: Object.keys(extraFields).length > 0 ? extraFields : undefined,
  };
}

function looksLikeContactForm(form: HTMLFormElement) {
  const fieldTokens = getFormFieldTokens(form);
  if (fieldTokens.length === 0) {
    return false;
  }

  const contactHints = [
    'name',
    'full name',
    'fullname',
    'email',
    'phone',
    'mobile',
    'tel',
    'message',
    'details',
    'comments',
    'comment',
    'projectdetails',
    'project details',
    'inquiry',
    'enquiry',
    'contact',
  ];

  return fieldTokens.some((token) => contactHints.some((hint) => token.includes(hint)));
}

function GeneratedCodeErrorView({ error, source }: { error: string; source: string }) {
  const lines = source.split(/\r?\n/);

  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="rounded-[2rem] border border-amber-400/20 bg-amber-500/10 p-8">
          <div className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-200">Generated code error</div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-white">The saved landing page code is being shown as-is and is currently not compiling.</h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-slate-300">No generic fallback layout was substituted. Fix the generated component source below and reload the page.</p>
          <div className="mt-6 rounded-2xl border border-rose-400/20 bg-slate-950/60 p-5 text-sm text-rose-200">
            {error}
          </div>
        </div>

        <section className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/30">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-white">Saved LandingPage source</h2>
            <div className="text-xs uppercase tracking-[0.2em] text-slate-400">{lines.length} lines</div>
          </div>
          <pre className="max-h-[70vh] overflow-auto rounded-2xl bg-black/40 p-5 text-xs leading-6 text-slate-200">
            <code>{source}</code>
          </pre>
        </section>
      </div>
    </main>
  );
}

export default function ClientRunner({ code, content, siteId }: Props) {
  const [Component, setComponent] = useState<RuntimeLandingPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorSource, setErrorSource] = useState<string | null>(null);
  const [contactStatus, setContactStatus] = useState<{ tone: 'success' | 'error' | 'pending'; message: string } | null>(null);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [iconsReady, setIconsReady] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const renderedContent = applyLogoDisplayMode(content);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.Icons = Icons;
      setIconsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!iconsReady) return;

    try {
      setError(null);
      setErrorSource(null);
      setComponent(null);

      if (typeof window !== 'undefined') {
        window.Icons = Icons;
      }

      let normalized = code;

      const hasTruncatedSvgIcon = /icon\s*:\s*['"]<svg[\s\S]*$/.test(normalized);
      if (hasTruncatedSvgIcon) {
        setError('Generated component source appears truncated inside an inline SVG string.');
        setErrorSource(normalized);
        return;
      }

      normalized = normalized.replace(
        /export\s+default\s+function\s+LandingPage\s*\(/g,
        'function LandingPage('
      );
      normalized = normalized.replace(/export\s+default\s+LandingPage\s*;?/g, '');
      normalized = normalized.replace(/^\s*export\s+.*$/gm, '');
      normalized = normalized.replace(/^\s*import\s+.*$/gm, '');

      normalized = normalized
        .replace(/\s+animate-\[[^\]]*\]/g, '')
        .replace(/opacity-0/g, 'opacity-100');

      normalized = stripInvalidStyleProps(normalized);

      normalized = normalized.replace(/icon\s*:\s*'[\s\S]*?'/g, "icon: ''");

      normalized = normalized.replace(
        /\{\s*getIconComponent\(([^)]+)\)\s*&&\s*<getIconComponent\([^)]*\)([^>]*)\/\>\s*\}/g,
        '{(() => { const Icon = getIconComponent($1); return Icon ? <Icon$2 /> : null; })()}'
      );
      normalized = normalized.replace(
        /<getIconComponent\(([^)]+)\)([^>]*)\/\>/g,
        '{(() => { const Icon = getIconComponent($1); return Icon ? <Icon$2 /> : null; })()}'
      );

      normalized = normalized.replace(
        /([A-Za-z_$][\w$]*)\.featuresText\?\.map\(/g,
        'normalizeFeatureList($1.featuresText).map('
      );
      normalized = normalized.replace(
        /([A-Za-z_$][\w$]*)\.featuresText\.map\(/g,
        'normalizeFeatureList($1.featuresText).map('
      );
      normalized = normalized.replace(
        /\.split\(\/\s*\?\s*\|s\*\[•·\]s\*\/\)/g,
        '.split(/\\r?\\n|\\s*[•·]\\s*/)'
      );

      const hasLandingDeclaration = /function\s+LandingPage\s*\(|(?:const|let|var)\s+LandingPage\s*=/.test(
        normalized
      );

      if (!hasLandingDeclaration) {
        let trimmed = normalized.trim();

        if (/};\s*$/.test(trimmed)) {
          trimmed = trimmed.replace(/};\s*$/, '');
        } else if (/}\s*$/.test(trimmed)) {
          trimmed = trimmed.replace(/}\s*$/, '');
        }

        normalized = `function LandingPage() {\n${trimmed}\n}`;
      }

      let codeForBabel = normalized;

      codeForBabel = codeForBabel
        .replace(/\bbg-\[#([0-9a-fA-F]{3,8})\](?:\/\d+)?/g, 'bg-brand')
        .replace(/\bhover:bg-\[#([0-9a-fA-F]{3,8})\](?:\/\d+)?/g, 'hover:bg-brand')
        .replace(/\btext-\[#([0-9a-fA-F]{3,8})\]/g, 'text-brand')
        .replace(/\bborder-\[#([0-9a-fA-F]{3,8})\]/g, 'border-brand');

      const transformed = Babel.transform(codeForBabel, {
        presets: [
          ['typescript', { isTSX: true, allExtensions: true }],
          'react',
        ],
        filename: 'LandingPage.tsx',
      }).code as string;

      const factory = new Function(
        'React',
        'Icons',
        'normalizeFeatureList',
        `${transformed}; return (typeof LandingPage !== 'undefined' ? LandingPage : (typeof exports !== 'undefined' && exports.default) || (typeof module !== 'undefined' && module.exports && module.exports.default));`
      ) as (
        reactValue: typeof React,
        iconsValue: typeof Icons,
        normalizeFeatureListFn: typeof normalizeFeatureList
      ) => RuntimeLandingPage;

      const Comp = factory(React, Icons, normalizeFeatureList);
      if (typeof Comp !== 'function') {
        setError('Generated source compiled, but it did not export a renderable LandingPage component.');
        setErrorSource(codeForBabel);
        return;
      }

      setComponent(() => Comp);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to compile generated code');
      setErrorSource(code);
    }
  }, [code, iconsReady]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const handleSubmit = async (event: Event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) {
        return;
      }

      if (!looksLikeContactForm(form)) {
        return;
      }

      const payload = buildInquiryPayload(new FormData(form), window.location.pathname);
      if (!payload) {
        return;
      }

      event.preventDefault();

      if (!payload.name || !payload.message || (!payload.email && !payload.phone)) {
        setContactStatus({
          tone: 'error',
          message: 'Please include name, message, and either email or phone.',
        });
        return;
      }

      if (contactSubmitting) {
        return;
      }

      setContactSubmitting(true);
      setContactStatus({ tone: 'pending', message: 'Sending inquiry...' });

      try {
        const response = await fetch(`/api/site/${siteId}/inquiries`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const body = await response.json().catch(() => ({}));
          throw new Error(body.error || 'Unable to send inquiry right now.');
        }

        form.reset();
        setContactStatus({
          tone: 'success',
          message: 'Inquiry sent successfully. The team will review it in admin.',
        });
      } catch (submissionError) {
        setContactStatus({
          tone: 'error',
          message: submissionError instanceof Error ? submissionError.message : 'Unable to send inquiry right now.',
        });
      } finally {
        setContactSubmitting(false);
      }
    };

    root.addEventListener('submit', handleSubmit, true);
    return () => root.removeEventListener('submit', handleSubmit, true);
  }, [contactSubmitting, siteId]);

  if (error) {
    return <GeneratedCodeErrorView error={error} source={errorSource || code} />;
  }

  if (!iconsReady) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-50 text-slate-900">
        <p className="text-sm text-slate-600">Preparing preview…</p>
      </main>
    );
  }

  if (!Component) {
    return <GeneratedCodeErrorView error="The generated code could not be turned into a renderable component." source={code} />;
  }

  return (
    <div ref={rootRef} className="relative">
      {contactStatus ? (
        <div className={contactStatus.tone === 'error' ? 'fixed bottom-4 right-4 z-40 max-w-sm rounded-2xl border border-rose-300 bg-white px-4 py-3 text-sm text-rose-700 shadow-[0_20px_45px_rgba(15,23,42,0.15)]' : contactStatus.tone === 'pending' ? 'fixed bottom-4 right-4 z-40 max-w-sm rounded-2xl border border-sky-300 bg-white px-4 py-3 text-sm text-sky-700 shadow-[0_20px_45px_rgba(15,23,42,0.15)]' : 'fixed bottom-4 right-4 z-40 max-w-sm rounded-2xl border border-emerald-300 bg-white px-4 py-3 text-sm text-emerald-700 shadow-[0_20px_45px_rgba(15,23,42,0.15)]'}>
          {contactStatus.message}
        </div>
      ) : null}
      <Component {...(renderedContent ? { content: renderedContent } : {})} />
    </div>
  );
}
