'use client';


import { useCallback, useEffect, useState } from 'react';
import { FiCopy, FiChevronDown, FiExternalLink, FiLock, FiLogOut, FiMenu, FiPlus, FiRefreshCw, FiSave, FiTrash2 } from 'react-icons/fi';
import { HiOutlineSparkles as SparkleIcon } from 'react-icons/hi2';

import type {
  AdminLandingPageContent,
  EditableHeroCta,
  EditableHowItWorksStep,
  EditableLogoItem,
  LogoDisplayMode,
  EditableNavLink,
  EditableFaqItem,
  EditablePortfolioItem,
  EditablePricingPlan,
  EditableServiceItem,
  EditableSocialLink,
  EditableStatItem,
  EditableTeamMember,
  EditableTestimonialItem,
  HeroCta,
} from '../../../../lib/content';
import {
  blankFaqItem,
  blankHeroCta,
  blankLogoItem,
  blankNavLink,
  blankPortfolioItem,
  blankPricingPlan,
  blankServiceItem,
  blankSocialLink,
  blankStatItem,
  blankStep,
  blankTeamMember,
  blankTestimonialItem,
  createAdminContent,
} from '../../../../lib/content';
import type { GeneratedSiteInquiry, GeneratedSiteInquiryStatus } from '../../../../lib/site-inquiries';
import type { PublicSiteAdminUser } from '../../../../lib/site-admin-users';
import type { SiteAdminRole } from '../../../../lib/site-admin';

interface AdminSiteMeta {
  id: string;
  createdAt: string;
  prompt?: string;
  debug?: {
    businessMode?: string;
    industry?: string;
    designDirection?: string;
    sectionOrder?: string[];
    inspirationReferences?: Array<{
      title: string;
      url: string;
      source: string;
    }>;
  };
}

type EditorSectionId =
  | 'overview'
  | 'navigation'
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

interface EditorSectionItem {
  id: EditorSectionId;
  title: string;
  description: string;
  summary: string;
}

interface EditorSectionGroup {
  label: string;
  items: EditorSectionItem[];
}

type ComparableSectionId = Exclude<EditorSectionId, 'overview'>;
type AdminView = 'content' | 'inquiries' | 'users';

interface AdminIdentity {
  id: string;
  name: string;
  email: string;
  role: SiteAdminRole;
  isActive: boolean;
  lastLoginAt: string | null;
  kind: 'legacy' | 'user';
}

interface AdminUserFormState {
  name: string;
  email: string;
  password: string;
  role: SiteAdminRole;
  isActive: boolean;
}

interface PageProps {
  params: { id: string };
}

const heroVariantOptions = [
  { label: 'Primary', value: 'primary' },
  { label: 'Secondary', value: 'secondary' },
];

const logoDisplayOptions = [
  { label: 'Name only', value: 'text' },
  { label: 'Image only', value: 'image' },
  { label: 'Image and name', value: 'both' },
];

const roleLabels: Record<SiteAdminRole, string> = {
  admin: 'Administrator',
  editor: 'Editor',
  support: 'Support',
};

const roleDescriptions: Record<SiteAdminRole, string> = {
  admin: 'Full control over content, inquiries, passwords, and user access.',
  editor: 'Can edit site content and use AI editing tools, but cannot manage users or inbox staff.',
  support: 'Can access and manage inquiries, but cannot edit site content or user access.',
};

const roleOptions = [
  { label: 'Administrator', value: 'admin' },
  { label: 'Editor', value: 'editor' },
  { label: 'Support', value: 'support' },
];

const initialUserForm: AdminUserFormState = {
  name: '',
  email: '',
  password: '',
  role: 'editor',
  isActive: true,
};

function canEditContent(role?: SiteAdminRole) {
  return role === 'admin' || role === 'editor';
}

function canManageInquiries(role?: SiteAdminRole) {
  return role === 'admin' || role === 'support';
}

function canManageUsers(role?: SiteAdminRole) {
  return role === 'admin';
}

function countEnabledItems<T extends { enabled: boolean }>(items: T[]) {
  return items.filter((item) => item.enabled).length;
}

function countEnabledSections(content: AdminLandingPageContent) {
  return [
    content.nav,
    content.hero,
    content.about,
    content.services,
    content.howItWorks,
    content.team,
    content.stats,
    content.logos,
    content.testimonials,
    content.portfolio,
    content.pricing,
    content.faq,
    content.primaryCta,
    content.contactForm,
    content.contactInfo,
  ].filter((section) => section.enabled).length;
}

function countEnabledSlots(content: AdminLandingPageContent) {
  return [
    countEnabledItems(content.nav.links),
    Number(content.nav.cta.enabled),
    countEnabledItems(content.hero.ctas),
    countEnabledItems(content.services.items),
    countEnabledItems(content.howItWorks.steps),
    countEnabledItems(content.team.members),
    countEnabledItems(content.stats.items),
    countEnabledItems(content.logos.items),
    countEnabledItems(content.testimonials.items),
    countEnabledItems(content.portfolio.items),
    countEnabledItems(content.pricing.plans),
    countEnabledItems(content.faq.items),
    countEnabledItems(content.footer.navLinks),
    countEnabledItems(content.footer.socialLinks),
  ].reduce((sum, value) => sum + value, 0);
}

function formatDate(value?: string) {
  if (!value) return 'Unknown';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return 'Unknown';

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

function cloneAdminContent(content: AdminLandingPageContent) {
  return JSON.parse(JSON.stringify(content)) as AdminLandingPageContent;
}

const sectionContentMap: Record<ComparableSectionId, keyof AdminLandingPageContent> = {
  navigation: 'nav',
  hero: 'hero',
  about: 'about',
  services: 'services',
  howItWorks: 'howItWorks',
  team: 'team',
  stats: 'stats',
  logos: 'logos',
  testimonials: 'testimonials',
  portfolio: 'portfolio',
  pricing: 'pricing',
  faq: 'faq',
  primaryCta: 'primaryCta',
  contactForm: 'contactForm',
  contactInfo: 'contactInfo',
  footer: 'footer',
};

const DEFAULT_EDITOR_SECTION_ORDER: ComparableSectionId[] = [
  'navigation',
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
  'contactForm',
  'contactInfo',
  'footer',
];

function normalizeEditorSectionOrder(value: unknown): ComparableSectionId[] {
  const provided = Array.isArray(value)
    ? value.filter((sectionId): sectionId is ComparableSectionId =>
        typeof sectionId === 'string' && DEFAULT_EDITOR_SECTION_ORDER.includes(sectionId as ComparableSectionId)
      )
    : [];

  const normalized: ComparableSectionId[] = [];

  for (const sectionId of [...provided, ...DEFAULT_EDITOR_SECTION_ORDER]) {
    if (!normalized.includes(sectionId)) {
      normalized.push(sectionId);
    }
  }

  return normalized;
}

function arraysMatch<T>(left: T[], right: T[]) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function moveSectionOrderItem(
  current: ComparableSectionId[],
  draggedId: ComparableSectionId,
  targetId: ComparableSectionId
) {
  if (draggedId === targetId) return current;

  const next = [...current];
  const fromIndex = next.indexOf(draggedId);
  const toIndex = next.indexOf(targetId);

  if (fromIndex === -1 || toIndex === -1) {
    return current;
  }

  next.splice(fromIndex, 1);
  next.splice(toIndex, 0, draggedId);
  return next;
}

function isSectionDirty(
  current: AdminLandingPageContent,
  saved: AdminLandingPageContent,
  sectionId: ComparableSectionId
) {
  const key = sectionContentMap[sectionId];
  return JSON.stringify(current[key]) !== JSON.stringify(saved[key]);
}

function countChangedFields(current: unknown, saved: unknown): number {
  if (Array.isArray(current) && Array.isArray(saved)) {
    const maxLength = Math.max(current.length, saved.length);
    let total = 0;

    for (let index = 0; index < maxLength; index += 1) {
      total += countChangedFields(current[index], saved[index]);
    }

    return total;
  }

  if (
    current !== null &&
    saved !== null &&
    typeof current === 'object' &&
    typeof saved === 'object'
  ) {
    const keys = new Set([
      ...Object.keys(current as Record<string, unknown>),
      ...Object.keys(saved as Record<string, unknown>),
    ]);

    let total = 0;
    for (const key of keys) {
      total += countChangedFields(
        (current as Record<string, unknown>)[key],
        (saved as Record<string, unknown>)[key]
      );
    }

    return total;
  }

  return JSON.stringify(current) === JSON.stringify(saved) ? 0 : 1;
}

export default function SiteAdminPage({ params }: PageProps) {
  // ...existing state declarations...
  const [userImages, setUserImages] = useState<any[]>([]);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  // Fetch user images on mount
  useEffect(() => {
    fetch('/api/user-images', { credentials: 'include' })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data.images)) setUserImages(data.images);
      });
  }, []);

  // Image gallery UI
  function renderImageGallery() {
    if (!userImages.length) return null;
    return (
      <section className="mb-8">
        <h3 className="font-bold text-slate-900 mb-2">Uploaded Images</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {userImages.map((img, idx) => {
            const url = `/api/user-images/${img.id}`;
            return (
              <div key={img.id || idx} className="flex flex-col items-center border border-slate-200 rounded-xl p-3 bg-white shadow-sm">
                <img src={url} alt={img.alt} className="w-24 h-24 object-cover rounded-lg border mb-2" />
                <div className="text-xs font-bold text-slate-900 truncate w-full text-center">{img.name}</div>
                <div className="text-[10px] text-slate-500 truncate italic w-full text-center mb-2">{img.alt || 'No alt text'}</div>
                <div className="flex flex-col gap-1 w-full">
                  <input
                    className="w-full text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1 mb-1"
                    value={url}
                    aria-label="Image URL"
                    readOnly
                    onFocus={e => e.target.select()}
                  />
                  <button
                    className="w-full text-xs px-2 py-1 rounded bg-sky-600 text-white font-semibold hover:bg-sky-700 transition flex items-center justify-center gap-1"
                    onClick={async () => {
                      await navigator.clipboard.writeText(url);
                      setCopyStatus(img.id);
                      setTimeout(() => setCopyStatus(null), 1200);
                    }}
                  >
                    <FiCopy className="h-3 w-3" /> {copyStatus === img.id ? 'Copied!' : 'Copy URL'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

// ...existing SiteAdminPage logic continues here (no duplicate export default)
    // AI action state (must be inside component)
    const [aiPrompt, setAiPrompt] = useState('');
    const [aiLoading, setAiLoading] = useState<string | null>(null);
    const [aiError, setAiError] = useState<string | null>(null);

    // AI action handler (must be inside component)
    async function handleSiteAI() {
      if (!content) return;
      const prompt = aiPrompt.trim();
      if (!prompt) {
        setAiError('Prompt is required.');
        return;
      }

      setAiLoading('site');
      setAiError(null);
      try {
        const res = await fetch(`/api/site/${id}/site-ai`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt, draftContent: content }),
        });
        if (res.status === 401) {
          setAuthRequired(true);
          setAdmin(null);
          setContent(null);
          setSavedSnapshot(null);
          throw new Error('Session expired. Please sign in again.');
        }
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'AI update failed');
        }
        const body = await res.json();
        const updatedContent = createAdminContent(body?.content || {});
        setContent(updatedContent);
        setSavedSnapshot(cloneAdminContent(updatedContent));
        setPreviewVersion(Date.now());
        setSavedMessage('Site updated by Gemini and preview refreshed');
      } catch (err: any) {
        setAiError(err?.message || 'AI update failed');
      } finally {
        setAiLoading(null);
      }
    }

    async function handleSectionAI(_sectionId: ComparableSectionId) {
      setActiveEditorSection('overview');
      await handleSiteAI();
    }
  const { id } = params;
  const [admin, setAdmin] = useState<AdminIdentity | null>(null);
  const [contentState, setContent] = useState<AdminLandingPageContent | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState<AdminLandingPageContent | null>(null);
  const [siteMeta, setSiteMeta] = useState<AdminSiteMeta | null>(null);
  const [inquiries, setInquiries] = useState<GeneratedSiteInquiry[]>([]);
  const [users, setUsers] = useState<PublicSiteAdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [inquiriesLoading, setInquiriesLoading] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingInquiryId, setUpdatingInquiryId] = useState<string | null>(null);
  const [rotatingPassword, setRotatingPassword] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [rotatedPassword, setRotatedPassword] = useState<string | null>(null);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userForm, setUserForm] = useState<AdminUserFormState>(initialUserForm);
  const [userSaving, setUserSaving] = useState(false);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [resettingUserPasswordId, setResettingUserPasswordId] = useState<string | null>(null);
  const [userStatus, setUserStatus] = useState<string | null>(null);
  const [issuedUserPassword, setIssuedUserPassword] = useState<{ userId: string; name: string; password: string } | null>(null);
  const [activeAdminView, setActiveAdminView] = useState<AdminView>('content');
  const [activeEditorSection, setActiveEditorSection] = useState<EditorSectionId>('overview');
  const [sectionOrder, setSectionOrder] = useState<ComparableSectionId[]>(DEFAULT_EDITOR_SECTION_ORDER);
  const [savedSectionOrder, setSavedSectionOrder] = useState<ComparableSectionId[]>(DEFAULT_EDITOR_SECTION_ORDER);
  const [draggedSectionId, setDraggedSectionId] = useState<ComparableSectionId | null>(null);
  const [previewVersion, setPreviewVersion] = useState(() => Date.now());
  const content = contentState ?? createAdminContent({});

  const loadContent = useCallback(async () => {
    setLoading(true);
    setSavedMessage(null);
    try {
      const meRes = await fetch(`/api/site/${id}/auth/me`, { cache: 'no-store' });
      if (meRes.status === 401) {
        setAuthRequired(true);
        setAdmin(null);
        setContent(null);
        setSavedSnapshot(null);
        setSiteMeta(null);
        setInquiries([]);
        setUsers([]);
        setError(null);
        return;
      }

      if (!meRes.ok) {
        const body = await meRes.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to load admin access');
      }

      const { admin: nextAdmin } = (await meRes.json()) as { admin: AdminIdentity };
      setAdmin(nextAdmin);

      if (canEditContent(nextAdmin.role)) {
        const res = await fetch(`/api/site/${id}/content`, { cache: 'no-store' });
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error || 'Failed to load content');
        }
        const data = await res.json();
        const nextContent = createAdminContent(data);
        setContent(nextContent);
        setSavedSnapshot(cloneAdminContent(nextContent));
        setPreviewVersion(Date.now());
        setSectionOrder(DEFAULT_EDITOR_SECTION_ORDER);
        setSavedSectionOrder(DEFAULT_EDITOR_SECTION_ORDER);

        const metaRes = await fetch(`/api/site/${id}/meta`, { cache: 'no-store' });
        if (metaRes.ok) {
          const meta = (await metaRes.json()) as AdminSiteMeta;
          setSiteMeta(meta);
          const nextOrder = normalizeEditorSectionOrder(meta.debug?.sectionOrder);
          setSectionOrder(nextOrder);
          setSavedSectionOrder(nextOrder);
        } else {
          setSiteMeta(null);
          setSectionOrder(DEFAULT_EDITOR_SECTION_ORDER);
          setSavedSectionOrder(DEFAULT_EDITOR_SECTION_ORDER);
        }
      } else {
        setContent(null);
        setSavedSnapshot(null);
        setSiteMeta(null);
        setSectionOrder(DEFAULT_EDITOR_SECTION_ORDER);
        setSavedSectionOrder(DEFAULT_EDITOR_SECTION_ORDER);
      }

      if (canManageInquiries(nextAdmin.role)) {
        setInquiriesLoading(true);
        const inquiryRes = await fetch(`/api/site/${id}/inquiries`, { cache: 'no-store' });
        if (inquiryRes.ok) {
          const nextInquiries = (await inquiryRes.json()) as GeneratedSiteInquiry[];
          setInquiries(nextInquiries);
        } else if (inquiryRes.status === 401) {
          setAuthRequired(true);
          setAdmin(null);
          setContent(null);
          setSavedSnapshot(null);
          setSiteMeta(null);
          setInquiries([]);
          setUsers([]);
          return;
        } else {
          setInquiries([]);
        }
      } else {
        setInquiries([]);
      }

      if (canManageUsers(nextAdmin.role)) {
        setUsersLoading(true);
        const usersRes = await fetch(`/api/site/${id}/users`, { cache: 'no-store' });
        if (usersRes.ok) {
          const nextUsers = (await usersRes.json()) as PublicSiteAdminUser[];
          setUsers(nextUsers);
        } else {
          setUsers([]);
        }
      } else {
        setUsers([]);
      }

      if (canEditContent(nextAdmin.role)) {
        setActiveAdminView('content');
      } else if (canManageInquiries(nextAdmin.role)) {
        setActiveAdminView('inquiries');
      }

      setAuthRequired(false);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to load content');
      setAdmin(null);
      setContent(null);
      setSavedSnapshot(null);
      setSiteMeta(null);
      setInquiries([]);
      setUsers([]);
    } finally {
      setInquiriesLoading(false);
      setUsersLoading(false);
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  useEffect(() => {
    if (!admin || !canManageInquiries(admin.role)) {
      return undefined;
    }

    const refreshInquiries = async () => {
      try {
        const inquiryRes = await fetch(`/api/site/${id}/inquiries`, { cache: 'no-store' });
        if (!inquiryRes.ok) {
          return;
        }

        const nextInquiries = (await inquiryRes.json()) as GeneratedSiteInquiry[];
        setInquiries(nextInquiries);
      } catch {
        // Ignore background refresh failures and keep the current inbox state.
      }
    };

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible' && activeAdminView === 'inquiries') {
        void refreshInquiries();
      }
    }, 15000);

    return () => window.clearInterval(intervalId);
  }, [activeAdminView, admin, id]);

  useEffect(() => {
    if (!admin) return;

    if (activeAdminView === 'content' && !canEditContent(admin.role)) {
      if (canManageInquiries(admin.role)) {
        setActiveAdminView('inquiries');
      }
    }
  }, [activeAdminView, admin]);

  const hasUnsavedChanges =
    (contentState && savedSnapshot
      ? JSON.stringify(content) !== JSON.stringify(savedSnapshot)
      : false) || !arraysMatch(sectionOrder, savedSectionOrder);

  const sectionOrderDirty = !arraysMatch(sectionOrder, savedSectionOrder);

  const dirtySectionIds: ComparableSectionId[] =
    contentState && savedSnapshot
      ? (Object.keys(sectionContentMap) as ComparableSectionId[]).filter((sectionId) =>
          isSectionDirty(content, savedSnapshot, sectionId)
        )
      : [];

  const sectionChangeCounts: Record<ComparableSectionId, number> =
    contentState && savedSnapshot
      ? (Object.keys(sectionContentMap) as ComparableSectionId[]).reduce(
          (accumulator, sectionId) => {
            const key = sectionContentMap[sectionId];
            accumulator[sectionId] = countChangedFields(content[key], savedSnapshot[key]);
            return accumulator;
          },
          {} as Record<ComparableSectionId, number>
        )
      : {
          navigation: 0,
          hero: 0,
          about: 0,
          services: 0,
          howItWorks: 0,
          team: 0,
          stats: 0,
          logos: 0,
          testimonials: 0,
          portfolio: 0,
          pricing: 0,
          faq: 0,
          primaryCta: 0,
          contactForm: 0,
          contactInfo: 0,
          footer: 0,
        };

  useEffect(() => {
    if (!hasUnsavedChanges) {
      return undefined;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName?.toLowerCase();
      const isTextInput =
        tagName === 'input' ||
        tagName === 'textarea' ||
        tagName === 'select' ||
        target?.isContentEditable;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();

        if (!saving && hasUnsavedChanges && canEditContent(admin?.role)) {
          void handleSave();
        }

        return;
      }

      if (
        event.key === 'Escape' &&
        activeEditorSection !== 'overview' &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        !isTextInput
      ) {
        event.preventDefault();
        setActiveEditorSection('overview');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeEditorSection, admin?.role, hasUnsavedChanges, saving, content]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setError(null);
    try {
      const res = await fetch(`/api/site/${id}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Login failed');
      }
      setEmail('');
      setPassword('');
      await loadContent();
    } catch (err: any) {
      setError(err?.message || 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch(`/api/site/${id}/auth/logout`, { method: 'POST' });
    setAdmin(null);
    setContent(null);
    setSavedSnapshot(null);
    setSiteMeta(null);
    setInquiries([]);
    setUsers([]);
    setAuthRequired(true);
    setSavedMessage(null);
    setRotatedPassword(null);
    setActiveAdminView('content');
    setActiveEditorSection('overview');
  }

  async function updateInquiryStatus(inquiryId: string, status: GeneratedSiteInquiryStatus) {
    setUpdatingInquiryId(inquiryId);
    setError(null);
    setSavedMessage(null);

    try {
      const res = await fetch(`/api/site/${id}/inquiries/${inquiryId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });

      if (res.status === 401) {
        setContent(null);
        setSavedSnapshot(null);
        setSiteMeta(null);
        setInquiries([]);
        setAuthRequired(true);
        throw new Error('Session expired. Please sign in again.');
      }

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to update inquiry');
      }

      const updated = (await res.json()) as GeneratedSiteInquiry;
      setInquiries((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setSavedMessage('Inquiry status updated');
    } catch (err: any) {
      setError(err?.message || 'Failed to update inquiry');
    } finally {
      setUpdatingInquiryId(null);
    }
  }

  async function handleSave() {
    if (!content || !canEditContent(admin?.role)) return;
    setSaving(true);
    setError(null);
    setSavedMessage(null);
    try {
      const [contentRes, metaRes] = await Promise.all([
        fetch(`/api/site/${id}/content`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(content),
        }),
        fetch(`/api/site/${id}/meta`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sectionOrder }),
        }),
      ]);

      if (contentRes.status === 401 || metaRes.status === 401) {
        setContent(null);
        setAuthRequired(true);
        throw new Error('Session expired. Please sign in again.');
      }

      if (!contentRes.ok || !metaRes.ok) {
        const body = await (!contentRes.ok ? contentRes : metaRes).json().catch(() => ({}));
        throw new Error(body.error || 'Failed to save');
      }

      const nextMeta = (await metaRes.json()) as AdminSiteMeta;
      setSavedSnapshot(cloneAdminContent(content));
      setSavedSectionOrder([...sectionOrder]);
      setSiteMeta(nextMeta);
      setPreviewVersion(Date.now());
      setSavedMessage('Changes saved and preview refreshed');
    } catch (err: any) {
      setError(err?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  }

  async function handleRotatePassword() {
    if (!canManageUsers(admin?.role)) return;
    setRotatingPassword(true);
    setError(null);
    setSavedMessage(null);
    try {
      const res = await fetch(`/api/site/${id}/auth/rotate`, {
        method: 'POST',
      });
      if (res.status === 401) {
        setContent(null);
        setAuthRequired(true);
        throw new Error('Session expired. Please sign in again.');
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to rotate password');
      }
      const body = (await res.json()) as { adminPassword: string };
      setRotatedPassword(body.adminPassword);
      setSavedMessage('Admin password rotated');
    } catch (err: any) {
      setError(err?.message || 'Failed to rotate password');
    } finally {
      setRotatingPassword(false);
    }
  }

  function patchSection<K extends keyof AdminLandingPageContent>(
    section: K,
    patch: Partial<AdminLandingPageContent[K]>
  ) {
    setContent((current: AdminLandingPageContent | null) =>
      current ? { ...current, [section]: { ...current[section], ...patch } } : current
    );
  }

  function replaceAt<T>(items: T[], index: number, nextItem: T) {
    return items.map((item, itemIndex) => (itemIndex === index ? nextItem : item));
  }

  function appendSectionArrayItem(section: keyof AdminLandingPageContent, field: string, item: unknown) {
    setContent((current) => {
      if (!current) return current;

      const nextSection = current[section] as Record<string, unknown>;
      const currentItems = Array.isArray(nextSection[field]) ? (nextSection[field] as unknown[]) : [];

      return {
        ...current,
        [section]: {
          ...nextSection,
          [field]: [...currentItems, item],
        },
      } as AdminLandingPageContent;
    });
  }

  function removeSectionArrayItem(
    section: keyof AdminLandingPageContent,
    field: string,
    index: number,
    createBlank: () => unknown
  ) {
    setContent((current) => {
      if (!current) return current;

      const nextSection = current[section] as Record<string, unknown>;
      const currentItems = Array.isArray(nextSection[field]) ? [...(nextSection[field] as unknown[])] : [];
      currentItems.splice(index, 1);

      return {
        ...current,
        [section]: {
          ...nextSection,
          [field]: currentItems.length > 0 ? currentItems : [createBlank()],
        },
      } as AdminLandingPageContent;
    });
  }

  function updateNavLink(index: number, patch: Partial<EditableNavLink>) {
    if (!content) return;
    const next = { ...content.nav.links[index], ...patch };
    patchSection('nav', { links: replaceAt(content.nav.links, index, next) });
  }

  function updateNavCta(patch: Partial<EditableHeroCta>) {
    if (!content) return;
    patchSection('nav', { cta: { ...content.nav.cta, ...patch } });
  }

  function updateHeroCta(index: number, patch: Partial<EditableHeroCta>) {
    if (!content) return;
    const next = { ...content.hero.ctas[index], ...patch };
    patchSection('hero', { ctas: replaceAt(content.hero.ctas, index, next) });
  }

  function updateService(index: number, patch: Partial<EditableServiceItem>) {
    if (!content) return;
    const next = { ...content.services.items[index], ...patch };
    patchSection('services', { items: replaceAt(content.services.items, index, next) });
  }

  function updateStep(index: number, patch: Partial<EditableHowItWorksStep>) {
    if (!content) return;
    const next = { ...content.howItWorks.steps[index], ...patch };
    patchSection('howItWorks', { steps: replaceAt(content.howItWorks.steps, index, next) });
  }

  function updateTeamMember(index: number, patch: Partial<EditableTeamMember>) {
    if (!content) return;
    const next = { ...content.team.members[index], ...patch };
    patchSection('team', { members: replaceAt(content.team.members, index, next) });
  }

  function updateStatItem(index: number, patch: Partial<EditableStatItem>) {
    if (!content) return;
    const next = { ...content.stats.items[index], ...patch };
    patchSection('stats', { items: replaceAt(content.stats.items, index, next) });
  }

  function updateLogoItem(index: number, patch: Partial<EditableLogoItem>) {
    if (!content) return;
    const next = { ...content.logos.items[index], ...patch };
    patchSection('logos', { items: replaceAt(content.logos.items, index, next) });
  }

  function updateTestimonialItem(index: number, patch: Partial<EditableTestimonialItem>) {
    if (!content) return;
    const next = { ...content.testimonials.items[index], ...patch };
    patchSection('testimonials', { items: replaceAt(content.testimonials.items, index, next) });
  }

  function updatePortfolioItem(index: number, patch: Partial<EditablePortfolioItem>) {
    if (!content) return;
    const next = { ...content.portfolio.items[index], ...patch };
    patchSection('portfolio', { items: replaceAt(content.portfolio.items, index, next) });
  }

  function updatePricingPlan(index: number, patch: Partial<EditablePricingPlan>) {
    if (!content) return;
    const next = { ...content.pricing.plans[index], ...patch };
    patchSection('pricing', { plans: replaceAt(content.pricing.plans, index, next) });
  }

  function updateFaqItem(index: number, patch: Partial<EditableFaqItem>) {
    if (!content) return;
    const next = { ...content.faq.items[index], ...patch };
    patchSection('faq', { items: replaceAt(content.faq.items, index, next) });
  }

  function updateFooterNavLink(index: number, patch: Partial<EditableNavLink>) {
    if (!content) return;
    const next = { ...content.footer.navLinks[index], ...patch };
    patchSection('footer', { navLinks: replaceAt(content.footer.navLinks, index, next) });
  }

  function updateSocialLink(index: number, patch: Partial<EditableSocialLink>) {
    if (!content) return;
    const next = { ...content.footer.socialLinks[index], ...patch };
    patchSection('footer', { socialLinks: replaceAt(content.footer.socialLinks, index, next) });
  }

  function refreshPreview() {
    setPreviewVersion(Date.now());
  }

  function handleUserFormChange<K extends keyof AdminUserFormState>(field: K, value: AdminUserFormState[K]) {
    setUserForm((current) => ({ ...current, [field]: value }));
  }

  function startEditingUser(user: PublicSiteAdminUser) {
    setEditingUserId(user.id);
    setUserForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      isActive: user.isActive,
    });
    setActiveAdminView('users');
    setUserStatus(`Editing ${user.name}`);
  }

  function resetUserForm() {
    setEditingUserId(null);
    setUserForm(initialUserForm);
    setIssuedUserPassword(null);
  }

  function createTemporaryPassword(length = 14) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    const cryptoApi = globalThis.crypto;
    if (cryptoApi?.getRandomValues) {
      const bytes = new Uint8Array(length);
      cryptoApi.getRandomValues(bytes);
      return Array.from(bytes, (value) => alphabet[value % alphabet.length]).join('');
    }

    return Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  }

  async function handleUserSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canManageUsers(admin?.role)) return;

    setUserSaving(true);
    setUserStatus(null);
    setError(null);

    try {
      const endpoint = editingUserId ? `/api/site/${id}/users/${editingUserId}` : `/api/site/${id}/users`;
      const method = editingUserId ? 'PUT' : 'POST';
      const payload = {
        ...userForm,
        password: userForm.password || undefined,
      };

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Unable to save user');
      }

      const savedUser = body as PublicSiteAdminUser;
      setUsers((current) => {
        if (editingUserId) {
          return current.map((user) => (user.id === savedUser.id ? savedUser : user));
        }

        return [savedUser, ...current];
      });

      setUserStatus(editingUserId ? 'User updated' : 'User created');
      resetUserForm();
    } catch (err: any) {
      setError(err?.message || 'Unable to save user');
    } finally {
      setUserSaving(false);
    }
  }

  async function handleUserDelete(userId: string) {
    if (!canManageUsers(admin?.role)) return;
    setDeletingUserId(userId);
    setError(null);
    setUserStatus(null);

    try {
      const res = await fetch(`/api/site/${id}/users/${userId}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Unable to delete user');
      }

      setUsers((current) => current.filter((user) => user.id !== userId));
      setUserStatus('User removed');
      if (editingUserId === userId) {
        resetUserForm();
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to delete user');
    } finally {
      setDeletingUserId(null);
    }
  }

  async function handleUserPasswordReset(user: PublicSiteAdminUser) {
    if (!canManageUsers(admin?.role)) return;

    setResettingUserPasswordId(user.id);
    setError(null);
    setUserStatus(null);

    try {
      const nextPassword = createTemporaryPassword();
      const res = await fetch(`/api/site/${id}/users/${user.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: nextPassword }),
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.error || 'Unable to reset password');
      }

      setIssuedUserPassword({ userId: user.id, name: user.name, password: nextPassword });
      setUserStatus(`Temporary password reset for ${user.name}`);
    } catch (err: any) {
      setError(err?.message || 'Unable to reset password');
    } finally {
      setResettingUserPasswordId(null);
    }
  }

  const sectionGroups: EditorSectionGroup[] = contentState
    ? [
        {
          label: 'Foundation',
          items: [
            {
              id: 'navigation',
              title: 'Navigation',
              description: 'Brand, top links, and navigation CTA.',
              summary: `${countEnabledItems(content.nav.links)}/${content.nav.links.length} links active`,
            },
            {
              id: 'hero',
              title: 'Hero',
              description: 'Opening headline, background, and CTAs.',
              summary: `${countEnabledItems(content.hero.ctas)}/${content.hero.ctas.length} CTAs active`,
            },
            {
              id: 'about',
              title: 'About',
              description: 'Story section with optional CTA.',
              summary: content.about.enabled ? 'Visible on site' : 'Hidden on site',
            },
          ],
        },
        {
          label: 'Build Trust',
          items: [
            {
              id: 'services',
              title: 'Services',
              description: 'Service cards and descriptions.',
              summary: `${countEnabledItems(content.services.items)}/${content.services.items.length} cards active`,
            },
            {
              id: 'howItWorks',
              title: 'How we work',
              description: 'Step-by-step process content.',
              summary: `${countEnabledItems(content.howItWorks.steps)}/${content.howItWorks.steps.length} steps active`,
            },
            {
              id: 'team',
              title: 'Team',
              description: 'Team bios and headshots.',
              summary: `${countEnabledItems(content.team.members)}/${content.team.members.length} members active`,
            },
            {
              id: 'stats',
              title: 'Stats',
              description: 'Outcomes and proof-point metrics.',
              summary: `${countEnabledItems(content.stats.items)}/${content.stats.items.length} stats active`,
            },
            {
              id: 'logos',
              title: 'Logo strip',
              description: 'Customers, partners, or press logos.',
              summary: `${countEnabledItems(content.logos.items)}/${content.logos.items.length} logos active`,
            },
            {
              id: 'testimonials',
              title: 'Testimonials',
              description: 'Quotes and attribution blocks.',
              summary: `${countEnabledItems(content.testimonials.items)}/${content.testimonials.items.length} quotes active`,
            },
            {
              id: 'portfolio',
              title: 'Portfolio',
              description: 'Case studies and proof items.',
              summary: `${countEnabledItems(content.portfolio.items)}/${content.portfolio.items.length} items active`,
            },
          ],
        },
        {
          label: 'Conversion',
          items: [
            {
              id: 'pricing',
              title: 'Pricing',
              description: 'Plans, plan CTAs, and features.',
              summary: `${countEnabledItems(content.pricing.plans)}/${content.pricing.plans.length} plans active`,
            },
            {
              id: 'faq',
              title: 'FAQ',
              description: 'Common objections and answers.',
              summary: `${countEnabledItems(content.faq.items)}/${content.faq.items.length} answers active`,
            },
            {
              id: 'primaryCta',
              title: 'Primary CTA',
              description: 'Main conversion block before contact.',
              summary: content.primaryCta.enabled ? 'Visible on site' : 'Hidden on site',
            },
            {
              id: 'contactForm',
              title: 'Message form',
              description: 'Lead capture form heading and support copy.',
              summary: content.contactForm.enabled ? 'Visible on site' : 'Hidden on site',
            },
            {
              id: 'contactInfo',
              title: 'Contact info',
              description: 'Direct email, phone, and address details.',
              summary: content.contactInfo.enabled ? 'Visible on site' : 'Hidden on site',
            },
            {
              id: 'footer',
              title: 'Footer',
              description: 'Footer links, branding, and social profiles.',
              summary: `${countEnabledItems(content.footer.navLinks)} links and ${countEnabledItems(content.footer.socialLinks)} socials`,
            },
          ],
        },
      ]
    : [];

  const sectionItemsById = new Map(
    sectionGroups.flatMap((group) => group.items.map((item) => [item.id, item] as const))
  );

  const orderedSectionItems = sectionOrder
    .map((sectionId) => sectionItemsById.get(sectionId))
    .filter((section): section is EditorSectionItem => Boolean(section));

  const selectedSection = sectionItemsById.get(activeEditorSection as ComparableSectionId);

  const selectedSectionDirty =
    activeEditorSection !== 'overview' && contentState && savedSnapshot
      ? isSectionDirty(content, savedSnapshot, activeEditorSection)
      : false;

  const inquiryCounts = inquiries.reduce(
    (accumulator, inquiry) => {
      accumulator.total += 1;
      accumulator[inquiry.status] += 1;
      return accumulator;
    },
    { total: 0, new: 0, read: 0, resolved: 0 } as Record<GeneratedSiteInquiryStatus | 'total', number>
  );

  const visibleSectionGroups = canEditContent(admin?.role) ? sectionGroups : [];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-stone-50 text-slate-900">
        <p className="text-sm text-slate-600">Loading admin workspace…</p>
      </main>
    );
  }

  if (authRequired || !admin) {
    return (
      <main className="min-h-screen bg-stone-50 text-slate-900">
        <div className="mx-auto grid min-h-screen max-w-5xl gap-10 px-6 py-12 md:grid-cols-[1.1fr_0.9fr] md:items-center">
          <section className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs uppercase tracking-[0.2em] text-sky-700">
              <FiLock className="h-3.5 w-3.5" />
              Protected admin
            </span>
            <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">
              Manage your generated landing page with a private editor.
            </h1>
            <p className="max-w-xl text-sm leading-7 text-slate-600 md:text-base">
              Every generated site ships with a fixed-slot content editor. Unused buttons, cards, and sections can be disabled instead of being removed.
            </p>
            <div className="rounded-3xl border border-stone-200 bg-white p-5 text-sm text-slate-600 shadow-[0_20px_50px_rgba(148,163,184,0.12)]">
              <p className="font-medium text-slate-900">Site preview</p>
              <a href={`/site/${id}`} className="mt-2 inline-flex items-center gap-2 text-sky-700 underline underline-offset-4">
                /site/{id}
                <FiExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>

          <section className="rounded-[28px] border border-stone-200 bg-white/90 p-6 shadow-[0_30px_100px_rgba(148,163,184,0.18)] backdrop-blur">
            <h2 className="text-xl font-semibold">Admin login</h2>
            <p className="mt-2 text-sm text-slate-500">Use a site admin email and password, or leave email blank and use the original site password.</p>
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs uppercase tracking-[0.2em] text-slate-500">Email</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-2xl border border-stone-300 bg-stone-50 px-4 py-3 text-sm outline-none ring-1 ring-transparent focus:border-sky-400 focus:bg-white focus:ring-sky-200"
                  placeholder="Optional for legacy password login"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs uppercase tracking-[0.2em] text-slate-500">Password</span>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-2xl border border-stone-300 bg-stone-50 px-4 py-3 text-sm outline-none ring-1 ring-transparent focus:border-sky-400 focus:bg-white focus:ring-sky-200"
                  placeholder="Enter site admin password"
                />
              </label>
              {error ? <p className="text-sm text-rose-600">{error}</p> : null}
              <button
                type="submit"
                disabled={loggingIn || !password.trim()}
                className="inline-flex w-full items-center justify-center rounded-2xl bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loggingIn ? 'Signing in…' : 'Enter admin'}
              </button>
            </form>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.12),_transparent_28%),linear-gradient(180deg,_#f8fafc_0%,_#f5f5f4_100%)] text-slate-900">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-stone-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="inline-flex items-center gap-2 text-sm font-semibold">
              <SparkleIcon  className="h-4 w-4 text-sky-700" />
              Site admin
            </p>
            <p className="text-xs text-slate-500">Workspace for generated-site content, section visibility, and admin operations.</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusPill tone={hasUnsavedChanges ? 'warning' : 'success'}>
                {hasUnsavedChanges
                  ? `${dirtySectionIds.length + Number(sectionOrderDirty)} change${dirtySectionIds.length + Number(sectionOrderDirty) === 1 ? '' : 's'} pending`
                  : 'All changes saved'}
              </StatusPill>
              {canManageInquiries(admin?.role) ? <StatusPill tone="neutral">{inquiryCounts.new} new inquiries</StatusPill> : null}
              {admin ? <StatusPill tone="neutral">{roleLabels[admin.role]}</StatusPill> : null}
              {sectionOrderDirty ? <StatusPill tone="warning">Section order changed</StatusPill> : null}
              <StatusPill tone="neutral">Preview updates after save</StatusPill>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href={`/site/${id}`} className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs text-slate-700 hover:border-slate-400">
              Open preview
              <FiExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={handleRotatePassword}
              disabled={rotatingPassword || !canManageUsers(admin?.role)}
              className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-900 hover:border-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiRefreshCw className="h-3.5 w-3.5" />
              {rotatingPassword ? 'Rotating…' : 'Rotate password'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs text-slate-700 hover:border-slate-400"
            >
              <FiLogOut className="h-3.5 w-3.5" />
              Log out
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !hasUnsavedChanges || !canEditContent(admin?.role)}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiSave className="h-3.5 w-3.5" />
              {saving ? 'Saving…' : hasUnsavedChanges ? `Save ${dirtySectionIds.length} change${dirtySectionIds.length === 1 ? '' : 's'}` : 'Saved'}
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
        {renderImageGallery()}
        {error ? <p className="text-sm text-rose-600">{error}</p> : null}
        {aiError && activeAdminView === 'content' && activeEditorSection !== 'overview' ? <p className="text-sm text-rose-600">{aiError}</p> : null}
        {savedMessage ? <p className="text-sm text-emerald-700">{savedMessage}</p> : null}
        {issuedUserPassword ? (
          <section className="rounded-[28px] border border-sky-300 bg-sky-50 p-5 text-sm text-sky-900 shadow-[0_20px_50px_rgba(14,165,233,0.12)]">
            <p className="font-semibold text-sky-950">Temporary user password</p>
            <p className="mt-1">Share this one-time password with {issuedUserPassword.name}. It is only shown once after reset.</p>
            <p className="mt-3 rounded-2xl border border-sky-200 bg-white px-4 py-3 font-mono text-base text-sky-950">
              {issuedUserPassword.password}
            </p>
          </section>
        ) : null}
        {rotatedPassword ? (
          <section className="rounded-[28px] border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900 shadow-[0_20px_50px_rgba(245,158,11,0.12)]">
            <p className="font-semibold text-amber-950">New admin password</p>
            <p className="mt-1">Store this now. It is only shown once after rotation.</p>
            <p className="mt-3 rounded-2xl border border-amber-200 bg-white px-4 py-3 font-mono text-base text-amber-950">
              {rotatedPassword}
            </p>
          </section>
        ) : null}

        <div className="grid gap-8 xl:grid-cols-[290px_minmax(0,1fr)] xl:items-start">
          <aside className="space-y-5 xl:sticky xl:top-24">
            <section className="rounded-[28px] border border-stone-200 bg-white/95 p-5 shadow-[0_20px_60px_rgba(148,163,184,0.12)]">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Workspace</p>
              <h1 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">Generated site editor</h1>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Review the site profile, jump directly into a section, then save once when the page is aligned.
              </p>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                Shortcuts: Ctrl/Cmd+S saves changes. Esc returns to overview when a field is not focused.
              </p>

              <dl className="mt-5 space-y-3 text-sm">
                <MetaRow label="Site ID" value={id} mono />
                <MetaRow label="Created" value={formatDate(siteMeta?.createdAt)} />
                <MetaRow label="Industry" value={siteMeta?.debug?.industry || 'Not specified'} />
                <MetaRow label="Mode" value={siteMeta?.debug?.businessMode || 'Not specified'} />
                <MetaRow label="Access" value={admin ? `${roleLabels[admin.role]}${admin.kind === 'legacy' ? ' · legacy password' : ''}` : 'Unknown'} />
                <MetaRow label="Editing status" value={hasUnsavedChanges ? 'Unsaved changes' : 'Synced'} />
              </dl>
            </section>

            <nav className="rounded-[28px] border border-stone-200 bg-white/95 p-4 shadow-[0_20px_60px_rgba(148,163,184,0.12)]">
              {canEditContent(admin?.role) ? (
              <button
                type="button"
                onClick={() => {
                  setActiveAdminView('content');
                  setActiveEditorSection('overview');
                }}
                className={activeAdminView === 'content' && activeEditorSection === 'overview' ? 'flex w-full flex-col rounded-2xl border border-sky-300 bg-sky-50 px-4 py-3 text-left' : 'flex w-full flex-col rounded-2xl border border-transparent px-4 py-3 text-left hover:border-stone-200 hover:bg-stone-50'}
              >
                <span className="flex items-center justify-between gap-3 text-sm font-semibold text-slate-950">
                  <span>Overview</span>
                  {hasUnsavedChanges && activeAdminView === 'content' ? <StatusPill tone="warning">Unsaved</StatusPill> : null}
                </span>
                <span className="mt-1 text-xs text-slate-500">Site profile, prompt, live section counts, and editing guidance.</span>
              </button>
              ) : null}

              {canManageInquiries(admin?.role) ? <button
                type="button"
                onClick={() => setActiveAdminView('inquiries')}
                className={activeAdminView === 'inquiries' ? 'mt-3 flex w-full flex-col rounded-2xl border border-sky-300 bg-sky-50 px-4 py-3 text-left' : 'mt-3 flex w-full flex-col rounded-2xl border border-transparent px-4 py-3 text-left hover:border-stone-200 hover:bg-stone-50'}
              >
                <span className="flex items-center justify-between gap-3 text-sm font-semibold text-slate-950">
                  <span>Inquiries</span>
                  {inquiryCounts.new > 0 ? <StatusPill tone="warning">{inquiryCounts.new} new</StatusPill> : <StatusPill tone="neutral">{inquiryCounts.total} total</StatusPill>}
                </span>
                <span className="mt-1 text-xs text-slate-500">Messages submitted from the live contact forms for this generated site.</span>
              </button> : null}

              {canManageUsers(admin?.role) ? <button
                type="button"
                onClick={() => setActiveAdminView('users')}
                className={activeAdminView === 'users' ? 'mt-3 flex w-full flex-col rounded-2xl border border-sky-300 bg-sky-50 px-4 py-3 text-left' : 'mt-3 flex w-full flex-col rounded-2xl border border-transparent px-4 py-3 text-left hover:border-stone-200 hover:bg-stone-50'}
              >
                <span className="flex items-center justify-between gap-3 text-sm font-semibold text-slate-950">
                  <span>Users</span>
                  <StatusPill tone="neutral">{users.length} total</StatusPill>
                </span>
                <span className="mt-1 text-xs text-slate-500">Create editors and support users for this site.</span>
              </button> : null}

              {visibleSectionGroups.length > 0 ? <div className="mt-4 space-y-4">
                <div className="space-y-2 rounded-2xl border border-stone-200 bg-stone-50/80 p-3">
                  <div className="px-1">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Page order</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">Drag sections to change the saved page order and preview flow.</p>
                  </div>
                  <div className="space-y-1">
                    {orderedSectionItems.map((section, index) => (
                      <button
                        key={section.id}
                        type="button"
                        draggable
                        onDragStart={() => setDraggedSectionId(section.id as ComparableSectionId)}
                        onDragEnd={() => setDraggedSectionId(null)}
                        onDragOver={(event) => event.preventDefault()}
                        onDrop={() => {
                          if (!draggedSectionId) return;
                          setSectionOrder((current) => moveSectionOrderItem(current, draggedSectionId, section.id as ComparableSectionId));
                          setDraggedSectionId(null);
                        }}
                        onClick={() => {
                          setActiveAdminView('content');
                          setActiveEditorSection(section.id);
                        }}
                        className={[
                          'flex w-full items-center justify-between rounded-2xl border px-3 py-2 text-left transition',
                          activeAdminView === 'content' && activeEditorSection === section.id
                            ? 'border-sky-300 bg-sky-50'
                            : draggedSectionId === section.id
                              ? 'border-sky-300 bg-white shadow-sm'
                              : 'border-transparent bg-white hover:border-stone-200',
                        ].join(' ')}
                      >
                        <span className="flex items-center gap-3">
                          <span className="text-xs font-semibold text-slate-400">{String(index + 1).padStart(2, '0')}</span>
                          <FiMenu className="h-4 w-4 text-slate-400" />
                          <span>
                            <span className="block text-sm font-medium text-slate-900">{section.title}</span>
                            <span className="block text-[11px] text-slate-500">{section.summary}</span>
                          </span>
                        </span>
                        {dirtySectionIds.includes(section.id as ComparableSectionId) ? <StatusPill tone="warning">Edited</StatusPill> : null}
                      </button>
                    ))}
                  </div>
                </div>

                {visibleSectionGroups.map((group) => (
                  <div key={group.label} className="space-y-2">
                    <p className="px-4 text-[11px] uppercase tracking-[0.2em] text-slate-500">{group.label}</p>
                    <div className="space-y-1">
                      {group.items.map((section) => (
                        <button
                          key={section.id}
                          type="button"
                          onClick={() => {
                            setActiveAdminView('content');
                            setActiveEditorSection(section.id);
                          }}
                          className={activeAdminView === 'content' && activeEditorSection === section.id ? 'flex w-full flex-col rounded-2xl border border-sky-300 bg-sky-50 px-4 py-3 text-left' : 'flex w-full flex-col rounded-2xl border border-transparent px-4 py-3 text-left hover:border-stone-200 hover:bg-stone-50'}
                        >
                          <span className="flex items-center justify-between gap-3 text-sm font-medium text-slate-900">
                            <span>{section.title}</span>
                            {dirtySectionIds.includes(section.id as ComparableSectionId) ? <StatusPill tone="warning">Edited</StatusPill> : null}
                          </span>
                          <span className="mt-1 text-xs text-slate-500">
                            {section.summary}
                            {sectionChangeCounts[section.id as ComparableSectionId] > 0 ? ` · ${sectionChangeCounts[section.id as ComparableSectionId]} fields changed` : ''}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div> : null}
            </nav>
          </aside>

          <div className={activeAdminView === 'content' && activeEditorSection !== 'overview' ? 'grid gap-6 2xl:grid-cols-[minmax(0,1fr)_360px] 2xl:items-start' : 'space-y-6'}>
            <div className="space-y-6">
            {activeAdminView === 'content' && content && activeEditorSection === 'overview' ? (
              <section className="space-y-6 rounded-[32px] border border-stone-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(148,163,184,0.14)]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Overview</p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Site editing workspace</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                      Repeated content uses fixed slots. Disable the pieces you do not need, keep the layout intact, and use the section navigator to edit one block at a time.
                    </p>
                  </div>
                  <a href={`/site/${id}`} className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-400">
                    Open live site
                    <FiExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>

                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                  <StatCard label="Enabled sections" value={`${countEnabledSections(content)}/15`} detail="Toggleable sections currently visible on the site." />
                  <StatCard label="Enabled slots" value={`${countEnabledSlots(content)}`} detail="Combined active CTAs, cards, links, plans, and list items." />
                  <StatCard label="Changed sections" value={`${dirtySectionIds.length}`} detail={hasUnsavedChanges ? 'Save now to push changes into the preview and live site.' : 'No pending edits in the current workspace.'} />
                  <StatCard label="New inquiries" value={`${inquiryCounts.new}`} detail={inquiryCounts.total > 0 ? `${inquiryCounts.total} messages captured for this site.` : 'No messages have been submitted yet.'} />
                </div>

                <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
                  <section className="rounded-[28px] border border-stone-200 bg-stone-50/70 p-5">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Prompt</p>
                    <p className="mt-3 text-sm leading-7 text-slate-700">
                      {siteMeta?.prompt?.trim() || 'No source prompt was stored for this generated site.'}
                    </p>
                  </section>

                  <section className="rounded-[28px] border border-stone-200 bg-stone-50/70 p-5">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Editing flow</p>
                    <ol className="mt-3 space-y-3 text-sm leading-6 text-slate-700">
                      <li>1. Start with overview and verify the prompt and visible-section counts.</li>
                      <li>2. Use the left navigation to focus on one section instead of scanning the full page.</li>
                      <li>3. Save whenever the preview needs to catch up, then refresh the frame if the browser still shows stale output.</li>
                    </ol>
                  </section>
                </div>

                <section className="rounded-[28px] border border-sky-200 bg-sky-50/70 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-sky-700">Site AI</p>
                      <h3 className="mt-2 text-xl font-semibold text-slate-950">Edit the whole generated site with one instruction</h3>
                      <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-600">
                        Mention the sections you want changed in one prompt, for example: “Rework the hero and pricing sections to feel more premium, simplify the FAQ, and tighten the footer.”
                      </p>
                    </div>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-full bg-sky-700 px-4 py-2 text-xs font-medium text-white disabled:opacity-60"
                      disabled={Boolean(aiLoading)}
                      onClick={() => void handleSiteAI()}
                    >
                      <SparkleIcon className="h-4 w-4" />
                      {aiLoading ? 'AI updating…' : 'Apply AI edit'}
                    </button>
                  </div>

                  <div className="mt-4">
                    <TextAreaField
                      label="Site AI prompt"
                      value={aiPrompt}
                      onChange={setAiPrompt}
                      help="Reference the whole page and name the sections you want adjusted. The AI rewrites the saved site code and content together."
                    />
                    {aiError ? <p className="mt-2 text-xs text-rose-600">{aiError}</p> : null}
                  </div>
                </section>

                <PreviewPanel
                  previewSrc={`/site/${id}?adminPreview=${previewVersion}`}
                  onRefresh={refreshPreview}
                  isStale={hasUnsavedChanges}
                />

                <section className="rounded-[28px] border border-stone-200 bg-stone-50/70 p-5">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Available sections</p>
                  <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {orderedSectionItems.map((section) => (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => setActiveEditorSection(section.id)}
                        className="rounded-2xl border border-stone-200 bg-white px-4 py-4 text-left transition hover:border-sky-300 hover:bg-sky-50"
                      >
                        <p className="text-sm font-semibold text-slate-950">{section.title}</p>
                        <p className="mt-1 text-xs text-slate-500">{section.description}</p>
                        <p className="mt-3 text-xs font-medium text-sky-700">{section.summary}</p>
                      </button>
                    ))}
                  </div>
                </section>
              </section>
            ) : null}

            {activeAdminView === 'content' && content && selectedSection ? (
              <section className="rounded-[28px] border border-stone-200 bg-white/95 p-5 shadow-[0_18px_50px_rgba(148,163,184,0.1)]">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Selected section</p>
                <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <h2 className="text-2xl font-semibold tracking-tight text-slate-950">{selectedSection.title}</h2>
                      {selectedSectionDirty ? <StatusPill tone="warning">Unsaved edits</StatusPill> : <StatusPill tone="success">Saved</StatusPill>}
                      {activeEditorSection !== 'overview' && sectionChangeCounts[activeEditorSection] > 0 ? (
                        <StatusPill tone="neutral">{sectionChangeCounts[activeEditorSection]} fields changed</StatusPill>
                      ) : null}
                    </div>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{selectedSection.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveEditorSection('overview')}
                    className="inline-flex items-center rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-400"
                  >
                    Back to overview
                  </button>
                </div>
              </section>
            ) : null}

            {activeAdminView === 'inquiries' ? (
              <section className="space-y-6 rounded-[32px] border border-stone-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(148,163,184,0.14)]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Inbox</p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Contact inquiries</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                      Messages submitted from the live site are captured here. Update the status as the team reviews and closes them out.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadContent()}
                    className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-400"
                  >
                    <FiRefreshCw className="h-3.5 w-3.5" />
                    Refresh inbox
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                  <StatCard label="Total" value={`${inquiryCounts.total}`} detail="All inquiries stored for this generated site." />
                  <StatCard label="New" value={`${inquiryCounts.new}`} detail="Unread submissions that still need attention." />
                  <StatCard label="Read" value={`${inquiryCounts.read}`} detail="Reviewed inquiries that are still in progress." />
                <SelectField
                  label="Footer brand display"
                  value={content.footer.logoDisplay || 'text'}
                  options={logoDisplayOptions}
                  onChange={(value) => patchSection('footer', { logoDisplay: value as LogoDisplayMode })}
                />
                  <StatCard label="Resolved" value={`${inquiryCounts.resolved}`} detail="Closed messages that no longer need follow-up." />
                </div>

                {inquiriesLoading ? <p className="text-sm text-slate-500">Loading inquiries…</p> : null}

                {!inquiriesLoading && inquiries.length === 0 ? (
                  <section className="rounded-[28px] border border-dashed border-stone-300 bg-stone-50/70 p-6 text-sm text-slate-600">
                    No inquiries yet. Once someone submits a contact form on the live site, the message will appear here.
                  </section>
                ) : null}

                <div className="space-y-4">
                  {inquiries.map((inquiry) => (
                    <article key={inquiry.id} className="rounded-[28px] border border-stone-200 bg-stone-50/70 p-5">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="text-lg font-semibold text-slate-950">{inquiry.name}</h3>
                            <InquiryStatusBadge status={inquiry.status} />
                          </div>
                          <p className="mt-2 text-sm text-slate-600">{inquiry.email}{inquiry.phone ? ` · ${inquiry.phone}` : ''}</p>
                          <p className="mt-1 text-xs text-slate-500">Submitted {formatDate(inquiry.createdAt)}{inquiry.sourcePath ? ` · ${inquiry.sourcePath}` : ''}</p>
                        </div>
                        <label className="block space-y-1.5 text-sm">
                          <span className="text-[11px] uppercase tracking-[0.2em] text-slate-500">Status</span>
                          <select
                            value={inquiry.status}
                            disabled={updatingInquiryId === inquiry.id}
                            onChange={(event) => void updateInquiryStatus(inquiry.id, event.target.value as GeneratedSiteInquiryStatus)}
                            className="rounded-2xl border border-stone-300 bg-white px-4 py-2 text-sm outline-none ring-1 ring-transparent focus:border-sky-400 focus:ring-sky-200 disabled:opacity-60"
                          >
                            <option value="new">New</option>
                            <option value="read">Read</option>
                            <option value="resolved">Resolved</option>
                          </select>
                        </label>
                      </div>

                      {(inquiry.company || inquiry.location) ? (
                        <p className="mt-3 text-sm text-slate-600">
                          {[inquiry.company, inquiry.location].filter(Boolean).join(' · ')}
                        </p>
                      ) : null}

                      <p className="mt-4 whitespace-pre-wrap rounded-2xl border border-stone-200 bg-white px-4 py-4 text-sm leading-6 text-slate-700">
                        {inquiry.message}
                      </p>

                      {inquiry.extraFields && Object.keys(inquiry.extraFields).length > 0 ? (
                        <dl className="mt-4 grid gap-3 md:grid-cols-2">
                          {Object.entries(inquiry.extraFields).map(([key, value]) => (
                            <div key={key} className="rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm">
                              <dt className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{key}</dt>
                              <dd className="mt-1 text-slate-700">{value}</dd>
                            </div>
                          ))}
                        </dl>
                      ) : null}
                    </article>
                  ))}
                </div>
              </section>
            ) : null}

            {activeAdminView === 'users' ? (
              <section className="space-y-6 rounded-[32px] border border-stone-200 bg-white/95 p-6 shadow-[0_24px_80px_rgba(148,163,184,0.14)]">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Access</p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">Admin users</h2>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
                      Create role-based access for content editors and inquiry responders. The original site password still works as a legacy owner login.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      resetUserForm();
                      setUserStatus(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:border-slate-400"
                  >
                    New user
                  </button>
                </div>

                {userStatus ? <p className="text-sm text-emerald-700">{userStatus}</p> : null}
                {usersLoading ? <p className="text-sm text-slate-500">Loading users…</p> : null}

                <div className="grid gap-4 md:grid-cols-3">
                  {roleOptions.map((roleOption) => (
                    <section key={roleOption.value} className="rounded-[24px] border border-stone-200 bg-stone-50/80 p-4">
                      <p className="text-sm font-semibold text-slate-950">{roleOption.label}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-600">{roleDescriptions[roleOption.value as SiteAdminRole]}</p>
                    </section>
                  ))}
                </div>

                <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
                  <form onSubmit={handleUserSubmit} className="space-y-4 rounded-[28px] border border-stone-200 bg-stone-50/70 p-5">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{editingUserId ? 'Edit user' : 'Create user'}</p>
                      <h3 className="mt-2 text-xl font-semibold text-slate-950">{editingUserId ? 'Update admin access' : 'Add admin user'}</h3>
                    </div>

                    <TextField label="Name" value={userForm.name} onChange={(value) => handleUserFormChange('name', value)} />
                    <TextField label="Email" value={userForm.email} onChange={(value) => handleUserFormChange('email', value)} />
                    <TextField label={editingUserId ? 'Password (leave blank to keep current)' : 'Password'} value={userForm.password} onChange={(value) => handleUserFormChange('password', value)} />
                    <SelectField label="Role" value={userForm.role} options={roleOptions} onChange={(value) => handleUserFormChange('role', value as SiteAdminRole)} />
                    <ToggleField label="User active" checked={userForm.isActive} onChange={(checked) => handleUserFormChange('isActive', checked)} />

                    <div className="flex flex-wrap gap-3">
                      <button type="submit" disabled={userSaving} className="inline-flex rounded-full bg-slate-900 px-4 py-2 text-xs font-medium text-white disabled:opacity-60">
                        {userSaving ? 'Saving…' : editingUserId ? 'Update user' : 'Create user'}
                      </button>
                      {editingUserId ? (
                        <button type="button" onClick={resetUserForm} className="inline-flex rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">
                          Cancel
                        </button>
                      ) : null}
                    </div>
                  </form>

                  <div className="space-y-4">
                    {users.length === 0 ? (
                      <section className="rounded-[28px] border border-dashed border-stone-300 bg-stone-50/70 p-6 text-sm text-slate-600">
                        No site-specific admin users yet. Create one to delegate content editing or inquiry handling.
                      </section>
                    ) : null}

                    {users.map((user) => (
                      <article key={user.id} className="rounded-[28px] border border-stone-200 bg-stone-50/70 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-3">
                              <h3 className="text-lg font-semibold text-slate-950">{user.name}</h3>
                              <StatusPill tone={user.isActive ? 'success' : 'warning'}>{user.isActive ? 'Active' : 'Inactive'}</StatusPill>
                              <StatusPill tone="neutral">{roleLabels[user.role]}</StatusPill>
                            </div>
                            <p className="mt-2 text-sm text-slate-600">{user.email}</p>
                            <p className="mt-1 text-xs text-slate-500">Last login {formatDate(user.lastLoginAt || undefined)} · Created {formatDate(user.createdAt)}</p>
                            <p className="mt-2 text-xs leading-5 text-slate-500">{roleDescriptions[user.role]}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => startEditingUser(user)} className="inline-flex rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-slate-700">
                              Edit
                            </button>
                            <button type="button" disabled={resettingUserPasswordId === user.id} onClick={() => void handleUserPasswordReset(user)} className="inline-flex rounded-full border border-sky-300 bg-sky-50 px-4 py-2 text-xs font-medium text-sky-700 disabled:opacity-60">
                              {resettingUserPasswordId === user.id ? 'Resetting…' : 'Reset password'}
                            </button>
                            <button type="button" disabled={deletingUserId === user.id} onClick={() => void handleUserDelete(user.id)} className="inline-flex rounded-full border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700 disabled:opacity-60">
                              {deletingUserId === user.id ? 'Removing…' : 'Delete'}
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}

            {content ? (
              <>

            {activeAdminView === 'content' && activeEditorSection === 'navigation' ? (
              <Panel title="Navigation bar" description="Branding, nav links, and an optional navigation CTA." changeCount={sectionChangeCounts.navigation}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Logo text" value={content.nav.logoText} onChange={(value) => patchSection('nav', { logoText: value })} />
            <TextField label="Logo image URL" value={content.nav.logoImageUrl} onChange={(value) => patchSection('nav', { logoImageUrl: value })} />
          </div>
          <SelectField
            label="Brand display"
            value={content.nav.logoDisplay || 'text'}
            options={logoDisplayOptions}
            onChange={(value) => patchSection('nav', { logoDisplay: value as LogoDisplayMode })}
          />

          <SlotCard title="Navigation CTA" enabled={content.nav.cta.enabled} onToggle={(enabled) => updateNavCta({ enabled })}>
            <div className="grid gap-3 md:grid-cols-3">
              <TextField label="Label" value={content.nav.cta.label} onChange={(value) => updateNavCta({ label: value })} />
              <TextField label="Href" value={content.nav.cta.href} onChange={(value) => updateNavCta({ href: value })} />
              <SelectField
                label="Variant"
                value={content.nav.cta.variant || 'primary'}
                options={heroVariantOptions}
                onChange={(value) => updateNavCta({ variant: value as HeroCta['variant'] })}
              />
            </div>
          </SlotCard>

          <div className="grid gap-4 md:grid-cols-2">
            {content.nav.links.map((link, index) => (
              <SlotCard
                key={index}
                title={`Nav link ${index + 1}`}
                enabled={link.enabled}
                onToggle={(enabled) => updateNavLink(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('nav', 'links', index, blankNavLink)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Label" value={link.label} onChange={(value) => updateNavLink(index, { label: value })} />
                  <TextField label="Href" value={link.href} onChange={(value) => updateNavLink(index, { href: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('nav', 'links', blankNavLink())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add nav link
          </button>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'hero' ? (
              <Panel title="Hero" description="Opening message, background, and two CTA slots." changeCount={sectionChangeCounts.hero}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Badge" value={content.hero.badge} onChange={(value) => patchSection('hero', { badge: value })} />
            <TextField label="Background image URL" value={content.hero.backgroundImageUrl} onChange={(value) => patchSection('hero', { backgroundImageUrl: value })} />
          </div>
          <TextField label="Hero title" value={content.hero.title} onChange={(value) => patchSection('hero', { title: value })} />
          <TextAreaField label="Hero subtitle" value={content.hero.subtitle} onChange={(value) => patchSection('hero', { subtitle: value })} />
          <ToggleField label="Use image overlay" checked={content.hero.overlay} onChange={(checked) => patchSection('hero', { overlay: checked })} />

          <div className="grid gap-4 md:grid-cols-2">
            {content.hero.ctas.map((cta, index) => (
              <SlotCard
                key={index}
                title={`Hero CTA ${index + 1}`}
                enabled={cta.enabled}
                onToggle={(enabled) => updateHeroCta(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('hero', 'ctas', index, blankHeroCta)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Label" value={cta.label} onChange={(value) => updateHeroCta(index, { label: value })} />
                  <TextField label="Href" value={cta.href} onChange={(value) => updateHeroCta(index, { href: value })} />
                  <SelectField
                    label="Variant"
                    value={cta.variant || 'primary'}
                    options={heroVariantOptions}
                    onChange={(value) => updateHeroCta(index, { variant: value as HeroCta['variant'] })}
                  />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('hero', 'ctas', blankHeroCta())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add hero CTA
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'services' ? (
              <Panel title="Services" description="Up to six service cards. Disable unused slots." enabled={content.services.enabled} onToggle={(enabled) => patchSection('services', { enabled })} changeCount={sectionChangeCounts.services}>
          <TextField label="Section title" value={content.services.title} onChange={(value) => patchSection('services', { title: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.services.items.map((item, index) => (
              <SlotCard
                key={index}
                title={`Service ${index + 1}`}
                enabled={item.enabled}
                onToggle={(enabled) => updateService(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('services', 'items', index, blankServiceItem)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Title" value={item.title} onChange={(value) => updateService(index, { title: value })} />
                  <TextField label="Icon label" value={item.icon || ''} onChange={(value) => updateService(index, { icon: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updateService(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Description" value={item.description} onChange={(value) => updateService(index, { description: value })} />
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('services', 'items', blankServiceItem())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add service card
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'howItWorks' ? (
              <Panel title="How we work" description="Up to six process steps with labels, icons, and imagery." enabled={content.howItWorks.enabled} onToggle={(enabled) => patchSection('howItWorks', { enabled })} changeCount={sectionChangeCounts.howItWorks}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Section title" value={content.howItWorks.title} onChange={(value) => patchSection('howItWorks', { title: value })} />
            <TextField label="Section subtitle" value={content.howItWorks.subtitle} onChange={(value) => patchSection('howItWorks', { subtitle: value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {content.howItWorks.steps.map((step, index) => (
              <SlotCard
                key={index}
                title={`Step ${index + 1}`}
                enabled={step.enabled}
                onToggle={(enabled) => updateStep(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('howItWorks', 'steps', index, blankStep)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Title" value={step.title} onChange={(value) => updateStep(index, { title: value })} />
                  <TextField label="Step label" value={step.stepLabel || ''} onChange={(value) => updateStep(index, { stepLabel: value })} />
                  <TextField label="Icon label" value={step.icon || ''} onChange={(value) => updateStep(index, { icon: value })} />
                  <TextField label="Image URL" value={step.imageUrl || ''} onChange={(value) => updateStep(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Description" value={step.description} onChange={(value) => updateStep(index, { description: value })} />
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('howItWorks', 'steps', blankStep())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add process step
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'team' ? (
              <Panel title="Team" description="Up to six team members with bios and headshots." enabled={content.team.enabled} onToggle={(enabled) => patchSection('team', { enabled })} changeCount={sectionChangeCounts.team}>
          <TextField label="Section title" value={content.team.title} onChange={(value) => patchSection('team', { title: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.team.members.map((member, index) => (
              <SlotCard
                key={index}
                title={`Team member ${index + 1}`}
                enabled={member.enabled}
                onToggle={(enabled) => updateTeamMember(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('team', 'members', index, blankTeamMember)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Name" value={member.name} onChange={(value) => updateTeamMember(index, { name: value })} />
                  <TextField label="Role" value={member.role} onChange={(value) => updateTeamMember(index, { role: value })} />
                  <TextField label="Headshot URL" value={member.imageUrl || ''} onChange={(value) => updateTeamMember(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Bio" value={member.bio || ''} onChange={(value) => updateTeamMember(index, { bio: value })} />
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('team', 'members', blankTeamMember())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add team member
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'stats' ? (
              <Panel title="Stats" description="Outcomes and proof-point metrics." enabled={content.stats.enabled} onToggle={(enabled) => patchSection('stats', { enabled })} changeCount={sectionChangeCounts.stats}>
          <TextField label="Section title" value={content.stats.title} onChange={(value) => patchSection('stats', { title: value })} />
          <TextField label="Section subtitle" value={content.stats.subtitle} onChange={(value) => patchSection('stats', { subtitle: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.stats.items.map((item, index) => (
              <SlotCard
                key={index}
                title={`Stat ${index + 1}`}
                enabled={item.enabled}
                onToggle={(enabled) => updateStatItem(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('stats', 'items', index, blankStatItem)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Value" value={item.value} onChange={(value) => updateStatItem(index, { value: value })} />
                  <TextField label="Label" value={item.label} onChange={(value) => updateStatItem(index, { label: value })} />
                  <TextAreaField label="Description" value={item.description} onChange={(value) => updateStatItem(index, { description: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('stats', 'items', blankStatItem())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add stat
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'logos' ? (
              <Panel title="Logo strip" description="Customers, partners, or press logos." enabled={content.logos.enabled} onToggle={(enabled) => patchSection('logos', { enabled })} changeCount={sectionChangeCounts.logos}>
          <TextField label="Section title" value={content.logos.title} onChange={(value) => patchSection('logos', { title: value })} />
          <TextField label="Section subtitle" value={content.logos.subtitle} onChange={(value) => patchSection('logos', { subtitle: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.logos.items.map((item, index) => (
              <SlotCard
                key={index}
                title={`Logo ${index + 1}`}
                enabled={item.enabled}
                onToggle={(enabled) => updateLogoItem(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('logos', 'items', index, blankLogoItem)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Name" value={item.name} onChange={(value) => updateLogoItem(index, { name: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updateLogoItem(index, { imageUrl: value })} />
                  <TextField label="Href" value={item.href || ''} onChange={(value) => updateLogoItem(index, { href: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('logos', 'items', blankLogoItem())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add logo
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'testimonials' ? (
              <Panel title="Testimonials" description="Quotes and attribution blocks." enabled={content.testimonials.enabled} onToggle={(enabled) => patchSection('testimonials', { enabled })} changeCount={sectionChangeCounts.testimonials}>
          <TextField label="Section title" value={content.testimonials.title} onChange={(value) => patchSection('testimonials', { title: value })} />
          <TextField label="Section subtitle" value={content.testimonials.subtitle} onChange={(value) => patchSection('testimonials', { subtitle: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.testimonials.items.map((item, index) => (
              <SlotCard
                key={index}
                title={`Testimonial ${index + 1}`}
                enabled={item.enabled}
                onToggle={(enabled) => updateTestimonialItem(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('testimonials', 'items', index, blankTestimonialItem)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextAreaField label="Quote" value={item.quote} onChange={(value) => updateTestimonialItem(index, { quote: value })} />
                  <TextField label="Author" value={item.author} onChange={(value) => updateTestimonialItem(index, { author: value })} />
                  <TextField label="Role" value={item.role || ''} onChange={(value) => updateTestimonialItem(index, { role: value })} />
                  <TextField label="Company" value={item.company || ''} onChange={(value) => updateTestimonialItem(index, { company: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updateTestimonialItem(index, { imageUrl: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('testimonials', 'items', blankTestimonialItem())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add testimonial
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'portfolio' ? (
              <Panel title="Portfolio" description="Case studies and proof items." enabled={content.portfolio.enabled} onToggle={(enabled) => patchSection('portfolio', { enabled })} changeCount={sectionChangeCounts.portfolio}>
          <TextField label="Section title" value={content.portfolio.title} onChange={(value) => patchSection('portfolio', { title: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.portfolio.items.map((item, index) => (
              <SlotCard
                key={index}
                title={`Portfolio item ${index + 1}`}
                enabled={item.enabled}
                onToggle={(enabled) => updatePortfolioItem(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('portfolio', 'items', index, blankPortfolioItem)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Title" value={item.title} onChange={(value) => updatePortfolioItem(index, { title: value })} />
                  <TextAreaField label="Description" value={item.description} onChange={(value) => updatePortfolioItem(index, { description: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updatePortfolioItem(index, { imageUrl: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('portfolio', 'items', blankPortfolioItem())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add portfolio item
          </button>
          <div className="flex items-end gap-2">
          </div>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'pricing' ? (
              <Panel title="Pricing" description="Plans, plan CTAs, and features." enabled={content.pricing.enabled} onToggle={(enabled) => patchSection('pricing', { enabled })} changeCount={sectionChangeCounts.pricing}>
          <TextField label="Section title" value={content.pricing.title} onChange={(value) => patchSection('pricing', { title: value })} />
          <TextField label="Section subtitle" value={content.pricing.subtitle} onChange={(value) => patchSection('pricing', { subtitle: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.pricing.plans.map((plan, index) => (
              <SlotCard
                key={index}
                title={`Plan ${index + 1}`}
                enabled={plan.enabled}
                onToggle={(enabled) => updatePricingPlan(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('pricing', 'plans', index, blankPricingPlan)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Name" value={plan.name} onChange={(value) => updatePricingPlan(index, { name: value })} />
                  <TextField label="Price" value={plan.price} onChange={(value) => updatePricingPlan(index, { price: value })} />
                  <TextField label="Billing period" value={plan.billingPeriod || ''} onChange={(value) => updatePricingPlan(index, { billingPeriod: value })} />
                  <TextAreaField label="Description" value={plan.description} onChange={(value) => updatePricingPlan(index, { description: value })} />
                  <TextAreaField label="Features text" value={plan.featuresText || ''} onChange={(value) => updatePricingPlan(index, { featuresText: value })} />
                  <TextField label="CTA label" value={plan.ctaLabel || ''} onChange={(value) => updatePricingPlan(index, { ctaLabel: value })} />
                  <TextField label="CTA href" value={plan.ctaHref || ''} onChange={(value) => updatePricingPlan(index, { ctaHref: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('pricing', 'plans', blankPricingPlan())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add pricing plan
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'faq' ? (
              <Panel title="FAQ" description="Common objections and answers." enabled={content.faq.enabled} onToggle={(enabled) => patchSection('faq', { enabled })} changeCount={sectionChangeCounts.faq}>
          <TextField label="Section title" value={content.faq.title} onChange={(value) => patchSection('faq', { title: value })} />
          <TextField label="Section subtitle" value={content.faq.subtitle} onChange={(value) => patchSection('faq', { subtitle: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.faq.items.map((item, index) => (
              <SlotCard
                key={index}
                title={`FAQ ${index + 1}`}
                enabled={item.enabled}
                onToggle={(enabled) => updateFaqItem(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('faq', 'items', index, blankFaqItem)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Question" value={item.question} onChange={(value) => updateFaqItem(index, { question: value })} />
                  <TextAreaField label="Answer" value={item.answer} onChange={(value) => updateFaqItem(index, { answer: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('faq', 'items', blankFaqItem())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add FAQ item
          </button>
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'primaryCta' ? (
              <Panel title="Primary CTA" description="Main conversion block before contact." enabled={content.primaryCta.enabled} onToggle={(enabled) => patchSection('primaryCta', { enabled })} changeCount={sectionChangeCounts.primaryCta}>
          <TextField label="Section title" value={content.primaryCta.title} onChange={(value) => patchSection('primaryCta', { title: value })} />
          <TextAreaField label="Description" value={content.primaryCta.description} onChange={(value) => patchSection('primaryCta', { description: value })} />
          <TextField label="Label" value={content.primaryCta.label} onChange={(value) => patchSection('primaryCta', { label: value })} />
          <TextField label="Background image URL" value={content.primaryCta.backgroundImageUrl} onChange={(value) => patchSection('primaryCta', { backgroundImageUrl: value })} />
          <TextField label="Button label" value={content.primaryCta.buttonLabel} onChange={(value) => patchSection('primaryCta', { buttonLabel: value })} />
          <TextField label="Button href" value={content.primaryCta.buttonHref} onChange={(value) => patchSection('primaryCta', { buttonHref: value })} />
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'contactForm' ? (
              <Panel title="Message form" description="Lead capture form heading and support copy." enabled={content.contactForm.enabled} onToggle={(enabled) => patchSection('contactForm', { enabled })} changeCount={sectionChangeCounts.contactForm}>
          <TextField label="Section title" value={content.contactForm.title} onChange={(value) => patchSection('contactForm', { title: value })} />
          <TextAreaField label="Description" value={content.contactForm.description} onChange={(value) => patchSection('contactForm', { description: value })} />
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'contactInfo' ? (
              <Panel title="Contact info" description="Direct email, phone, and address details." enabled={content.contactInfo.enabled} onToggle={(enabled) => patchSection('contactInfo', { enabled })} changeCount={sectionChangeCounts.contactInfo}>
          <TextField label="Address" value={content.contactInfo.address} onChange={(value) => patchSection('contactInfo', { address: value })} />
          <TextField label="Phone" value={content.contactInfo.phone} onChange={(value) => patchSection('contactInfo', { phone: value })} />
          <TextField label="Email" value={content.contactInfo.email} onChange={(value) => patchSection('contactInfo', { email: value })} />
              </Panel>
            ) : null}
            {activeAdminView === 'content' && activeEditorSection === 'footer' ? (
              <Panel title="Footer" description="Footer links, branding, and social profiles." enabled={content.footer.enabled} onToggle={(enabled) => patchSection('footer', { enabled })} changeCount={sectionChangeCounts.footer}>
          <TextField label="Logo text" value={content.footer.logoText} onChange={(value) => patchSection('footer', { logoText: value })} />
          <TextField label="Logo image URL" value={content.footer.logoImageUrl} onChange={(value) => patchSection('footer', { logoImageUrl: value })} />
          <TextField label="Extra text" value={content.footer.extraText} onChange={(value) => patchSection('footer', { extraText: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.footer.navLinks.map((link, index) => (
              <SlotCard
                key={index}
                title={`Footer link ${index + 1}`}
                enabled={link.enabled}
                onToggle={(enabled) => updateFooterNavLink(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('footer', 'navLinks', index, blankNavLink)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Label" value={link.label} onChange={(value) => updateFooterNavLink(index, { label: value })} />
                  <TextField label="Href" value={link.href} onChange={(value) => updateFooterNavLink(index, { href: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('footer', 'navLinks', blankNavLink())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add footer link
          </button>
          <div className="grid gap-4 md:grid-cols-2">
            {content.footer.socialLinks.map((link, index) => (
              <SlotCard
                key={index}
                title={`Social link ${index + 1}`}
                enabled={link.enabled}
                onToggle={(enabled) => updateSocialLink(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('footer', 'socialLinks', index, blankSocialLink)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3">
                  <TextField label="Label" value={link.label} onChange={(value) => updateSocialLink(index, { label: value })} />
                  <TextField label="Href" value={link.href} onChange={(value) => updateSocialLink(index, { href: value })} />
                  <TextField label="Icon" value={link.icon || ''} onChange={(value) => updateSocialLink(index, { icon: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('footer', 'socialLinks', blankSocialLink())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add social link
          </button>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'about' ? (
              <Panel title="About" description="Story content, supporting image, and optional CTA." enabled={content.about.enabled} onToggle={(enabled) => patchSection('about', { enabled })} changeCount={sectionChangeCounts.about}>
          <TextField label="Section title" value={content.about.title} onChange={(value) => patchSection('about', { title: value })} />
          <TextAreaField label="Body" value={content.about.body} onChange={(value) => patchSection('about', { body: value })} />
          <div className="grid gap-4 md:grid-cols-3">
            <TextField label="Image URL" value={content.about.imageUrl} onChange={(value) => patchSection('about', { imageUrl: value })} />
            <TextField label="CTA label" value={content.about.ctaLabel} onChange={(value) => patchSection('about', { ctaLabel: value })} />
            <TextField label="CTA href" value={content.about.ctaHref} onChange={(value) => patchSection('about', { ctaHref: value })} />
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'services' ? (
              <Panel title="Services" description="Up to six service cards. Disable unused slots." enabled={content.services.enabled} onToggle={(enabled) => patchSection('services', { enabled })} changeCount={sectionChangeCounts.services}>
          <TextField label="Section title" value={content.services.title} onChange={(value) => patchSection('services', { title: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.services.items.map((item, index) => (
              <SlotCard key={index} title={`Service ${index + 1}`} enabled={item.enabled} onToggle={(enabled) => updateService(index, { enabled })}>
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Title" value={item.title} onChange={(value) => updateService(index, { title: value })} />
                  <TextField label="Icon label" value={item.icon || ''} onChange={(value) => updateService(index, { icon: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updateService(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Description" value={item.description} onChange={(value) => updateService(index, { description: value })} />
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'howItWorks' ? (
              <Panel title="How we work" description="Up to six process steps with labels, icons, and imagery." enabled={content.howItWorks.enabled} onToggle={(enabled) => patchSection('howItWorks', { enabled })} changeCount={sectionChangeCounts.howItWorks}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Section title" value={content.howItWorks.title} onChange={(value) => patchSection('howItWorks', { title: value })} />
            <TextField label="Section subtitle" value={content.howItWorks.subtitle} onChange={(value) => patchSection('howItWorks', { subtitle: value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {content.howItWorks.steps.map((step, index) => (
              <SlotCard key={index} title={`Step ${index + 1}`} enabled={step.enabled} onToggle={(enabled) => updateStep(index, { enabled })}>
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Title" value={step.title} onChange={(value) => updateStep(index, { title: value })} />
                  <TextField label="Step label" value={step.stepLabel || ''} onChange={(value) => updateStep(index, { stepLabel: value })} />
                  <TextField label="Icon label" value={step.icon || ''} onChange={(value) => updateStep(index, { icon: value })} />
                  <TextField label="Image URL" value={step.imageUrl || ''} onChange={(value) => updateStep(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Description" value={step.description} onChange={(value) => updateStep(index, { description: value })} />
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'team' ? (
              <Panel title="Team" description="Up to six team members with bios and headshots." enabled={content.team.enabled} onToggle={(enabled) => patchSection('team', { enabled })} changeCount={sectionChangeCounts.team}>
          <TextField label="Section title" value={content.team.title} onChange={(value) => patchSection('team', { title: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.team.members.map((member, index) => (
              <SlotCard key={index} title={`Team member ${index + 1}`} enabled={member.enabled} onToggle={(enabled) => updateTeamMember(index, { enabled })}>
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Name" value={member.name} onChange={(value) => updateTeamMember(index, { name: value })} />
                  <TextField label="Role" value={member.role} onChange={(value) => updateTeamMember(index, { role: value })} />
                  <TextField label="Headshot URL" value={member.imageUrl || ''} onChange={(value) => updateTeamMember(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Bio" value={member.bio || ''} onChange={(value) => updateTeamMember(index, { bio: value })} />
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'stats' ? (
              <Panel title="Stats" description="Key numbers, outcomes, or proof points." enabled={content.stats.enabled} onToggle={(enabled) => patchSection('stats', { enabled })} changeCount={sectionChangeCounts.stats}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Section title" value={content.stats.title} onChange={(value) => patchSection('stats', { title: value })} />
            <TextField label="Section subtitle" value={content.stats.subtitle} onChange={(value) => patchSection('stats', { subtitle: value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {content.stats.items.map((item, index) => (
              <SlotCard key={index} title={`Stat ${index + 1}`} enabled={item.enabled} onToggle={(enabled) => updateStatItem(index, { enabled })}>
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Value" value={item.value} onChange={(value) => updateStatItem(index, { value })} />
                  <TextField label="Label" value={item.label} onChange={(value) => updateStatItem(index, { label: value })} />
                </div>
                <TextAreaField label="Description" value={item.description || ''} onChange={(value) => updateStatItem(index, { description: value })} />
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'logos' ? (
              <Panel title="Logo strip" description="Partner, customer, or press logos." enabled={content.logos.enabled} onToggle={(enabled) => patchSection('logos', { enabled })} changeCount={sectionChangeCounts.logos}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Section title" value={content.logos.title} onChange={(value) => patchSection('logos', { title: value })} />
            <TextField label="Section subtitle" value={content.logos.subtitle} onChange={(value) => patchSection('logos', { subtitle: value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {content.logos.items.map((item, index) => (
              <SlotCard key={index} title={`Logo ${index + 1}`} enabled={item.enabled} onToggle={(enabled) => updateLogoItem(index, { enabled })}>
                <div className="grid gap-3">
                  <TextField label="Name" value={item.name} onChange={(value) => updateLogoItem(index, { name: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updateLogoItem(index, { imageUrl: value })} />
                  <TextField label="Link URL" value={item.href || ''} onChange={(value) => updateLogoItem(index, { href: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'testimonials' ? (
              <Panel title="Testimonials" description="Customer quotes and attribution blocks." enabled={content.testimonials.enabled} onToggle={(enabled) => patchSection('testimonials', { enabled })} changeCount={sectionChangeCounts.testimonials}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Section title" value={content.testimonials.title} onChange={(value) => patchSection('testimonials', { title: value })} />
            <TextField label="Section subtitle" value={content.testimonials.subtitle} onChange={(value) => patchSection('testimonials', { subtitle: value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {content.testimonials.items.map((item, index) => (
              <SlotCard key={index} title={`Testimonial ${index + 1}`} enabled={item.enabled} onToggle={(enabled) => updateTestimonialItem(index, { enabled })}>
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Author" value={item.author} onChange={(value) => updateTestimonialItem(index, { author: value })} />
                  <TextField label="Role" value={item.role || ''} onChange={(value) => updateTestimonialItem(index, { role: value })} />
                  <TextField label="Company" value={item.company || ''} onChange={(value) => updateTestimonialItem(index, { company: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updateTestimonialItem(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Quote" value={item.quote} onChange={(value) => updateTestimonialItem(index, { quote: value })} />
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'portfolio' ? (
              <Panel title="Portfolio" description="Up to six proof items or case studies." enabled={content.portfolio.enabled} onToggle={(enabled) => patchSection('portfolio', { enabled })} changeCount={sectionChangeCounts.portfolio}>
          <TextField label="Section title" value={content.portfolio.title} onChange={(value) => patchSection('portfolio', { title: value })} />
          <div className="grid gap-4 md:grid-cols-2">
            {content.portfolio.items.map((item, index) => (
              <SlotCard
                key={index}
                title={`Portfolio item ${index + 1}`}
                enabled={item.enabled}
                onToggle={(enabled) => updatePortfolioItem(index, { enabled })}
                actions={
                  <button
                    type="button"
                    onClick={() => removeSectionArrayItem('portfolio', 'items', index, blankPortfolioItem)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-[11px] font-medium text-rose-700"
                  >
                    <FiTrash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                }
              >
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Title" value={item.title} onChange={(value) => updatePortfolioItem(index, { title: value })} />
                  <TextField label="Image URL" value={item.imageUrl || ''} onChange={(value) => updatePortfolioItem(index, { imageUrl: value })} />
                </div>
                <TextAreaField label="Description" value={item.description} onChange={(value) => updatePortfolioItem(index, { description: value })} />
              </SlotCard>
            ))}
          </div>
          <button
            type="button"
            onClick={() => appendSectionArrayItem('portfolio', 'items', blankPortfolioItem())}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700"
          >
            <FiPlus className="h-4 w-4" />
            Add portfolio item
          </button>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'pricing' ? (
              <Panel title="Pricing" description="Up to four pricing plans with CTA and feature summary." enabled={content.pricing.enabled} onToggle={(enabled) => patchSection('pricing', { enabled })} changeCount={sectionChangeCounts.pricing}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Section title" value={content.pricing.title} onChange={(value) => patchSection('pricing', { title: value })} />
            <TextField label="Section subtitle" value={content.pricing.subtitle} onChange={(value) => patchSection('pricing', { subtitle: value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {content.pricing.plans.map((plan, index) => (
              <SlotCard key={index} title={`Plan ${index + 1}`} enabled={plan.enabled} onToggle={(enabled) => updatePricingPlan(index, { enabled })}>
                <div className="grid gap-3 md:grid-cols-2">
                  <TextField label="Plan name" value={plan.name} onChange={(value) => updatePricingPlan(index, { name: value })} />
                  <TextField label="Price" value={plan.price} onChange={(value) => updatePricingPlan(index, { price: value })} />
                  <TextField label="Billing period" value={plan.billingPeriod || ''} onChange={(value) => updatePricingPlan(index, { billingPeriod: value })} />
                  <TextField label="CTA label" value={plan.ctaLabel || ''} onChange={(value) => updatePricingPlan(index, { ctaLabel: value })} />
                  <TextField label="CTA href" value={plan.ctaHref || ''} onChange={(value) => updatePricingPlan(index, { ctaHref: value })} />
                </div>
                <ToggleField label="Featured plan" checked={Boolean(plan.featured)} onChange={(checked) => updatePricingPlan(index, { featured: checked })} />
                <TextAreaField label="Description" value={plan.description || ''} onChange={(value) => updatePricingPlan(index, { description: value })} />
                <TextAreaField label="Features summary" value={plan.featuresText || ''} onChange={(value) => updatePricingPlan(index, { featuresText: value })} />
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'faq' ? (
              <Panel title="FAQ" description="Common questions and answers." enabled={content.faq.enabled} onToggle={(enabled) => patchSection('faq', { enabled })} changeCount={sectionChangeCounts.faq}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Section title" value={content.faq.title} onChange={(value) => patchSection('faq', { title: value })} />
            <TextField label="Section subtitle" value={content.faq.subtitle} onChange={(value) => patchSection('faq', { subtitle: value })} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {content.faq.items.map((item, index) => (
              <SlotCard key={index} title={`FAQ ${index + 1}`} enabled={item.enabled} onToggle={(enabled) => updateFaqItem(index, { enabled })}>
                <TextField label="Question" value={item.question} onChange={(value) => updateFaqItem(index, { question: value })} />
                <TextAreaField label="Answer" value={item.answer} onChange={(value) => updateFaqItem(index, { answer: value })} />
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'primaryCta' ? (
              <Panel title="Primary CTA" description="Main conversion block before contact." enabled={content.primaryCta.enabled} onToggle={(enabled) => patchSection('primaryCta', { enabled })} changeCount={sectionChangeCounts.primaryCta}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Title" value={content.primaryCta.title} onChange={(value) => patchSection('primaryCta', { title: value })} />
            <TextField label="Label / badge" value={content.primaryCta.label} onChange={(value) => patchSection('primaryCta', { label: value })} />
            <TextField label="Background image URL" value={content.primaryCta.backgroundImageUrl} onChange={(value) => patchSection('primaryCta', { backgroundImageUrl: value })} />
            <TextField label="Button label" value={content.primaryCta.buttonLabel} onChange={(value) => patchSection('primaryCta', { buttonLabel: value })} />
            <TextField label="Button href" value={content.primaryCta.buttonHref} onChange={(value) => patchSection('primaryCta', { buttonHref: value })} />
          </div>
          <TextAreaField label="Description" value={content.primaryCta.description} onChange={(value) => patchSection('primaryCta', { description: value })} />
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'contactForm' ? (
              <Panel title="Message form" description="Heading and support copy for the enquiry form." enabled={content.contactForm.enabled} onToggle={(enabled) => patchSection('contactForm', { enabled })} changeCount={sectionChangeCounts.contactForm}>
          <TextField label="Heading / title" value={content.contactForm.title} onChange={(value) => patchSection('contactForm', { title: value })} />
          <TextAreaField label="Description" value={content.contactForm.description} onChange={(value) => patchSection('contactForm', { description: value })} />
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'contactInfo' ? (
              <Panel title="Contact info" description="Direct contact details shown on the page." enabled={content.contactInfo.enabled} onToggle={(enabled) => patchSection('contactInfo', { enabled })} changeCount={sectionChangeCounts.contactInfo}>
          <div className="grid gap-4 md:grid-cols-3">
            <TextField label="Address" value={content.contactInfo.address} onChange={(value) => patchSection('contactInfo', { address: value })} />
            <TextField label="Phone" value={content.contactInfo.phone} onChange={(value) => patchSection('contactInfo', { phone: value })} />
            <TextField label="Email" value={content.contactInfo.email} onChange={(value) => patchSection('contactInfo', { email: value })} />
          </div>
              </Panel>
            ) : null}

            {activeAdminView === 'content' && activeEditorSection === 'footer' ? (
              <Panel title="Footer" description="Footer branding, links, social profiles, and copyright copy." changeCount={sectionChangeCounts.footer}>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Footer logo text" value={content.footer.logoText} onChange={(value) => patchSection('footer', { logoText: value })} />
            <TextField label="Footer logo image URL" value={content.footer.logoImageUrl} onChange={(value) => patchSection('footer', { logoImageUrl: value })} />
          </div>
          <SelectField
            label="Footer brand display"
            value={content.footer.logoDisplay || 'text'}
            options={logoDisplayOptions}
            onChange={(value) => patchSection('footer', { logoDisplay: value as LogoDisplayMode })}
          />
          <TextField label="Footer extra text" value={content.footer.extraText} onChange={(value) => patchSection('footer', { extraText: value })} />

          <div className="grid gap-4 md:grid-cols-2">
            {content.footer.navLinks.map((link, index) => (
              <SlotCard key={index} title={`Footer link ${index + 1}`} enabled={link.enabled} onToggle={(enabled) => updateFooterNavLink(index, { enabled })}>
                <div className="grid gap-3">
                  <TextField label="Label" value={link.label} onChange={(value) => updateFooterNavLink(index, { label: value })} />
                  <TextField label="Href" value={link.href} onChange={(value) => updateFooterNavLink(index, { href: value })} />
                </div>
              </SlotCard>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {content.footer.socialLinks.map((link, index) => (
              <SlotCard key={index} title={`Social link ${index + 1}`} enabled={link.enabled} onToggle={(enabled) => updateSocialLink(index, { enabled })}>
                <div className="grid gap-3">
                  <TextField label="Label" value={link.label} onChange={(value) => updateSocialLink(index, { label: value })} />
                  <TextField label="Href" value={link.href} onChange={(value) => updateSocialLink(index, { href: value })} />
                  <TextField label="Icon label" value={link.icon || ''} onChange={(value) => updateSocialLink(index, { icon: value })} />
                </div>
              </SlotCard>
            ))}
          </div>
              </Panel>
            ) : null}
              </>
            ) : null}
            </div>

            {contentState && activeAdminView === 'content' && activeEditorSection !== 'overview' ? (
              <div className="2xl:sticky 2xl:top-24">
                <PreviewPanel
                  previewSrc={`/site/${id}?adminPreview=${previewVersion}`}
                  onRefresh={refreshPreview}
                  isStale={hasUnsavedChanges}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

function StatCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <section className="rounded-[24px] border border-stone-200 bg-stone-50/80 p-4">
      <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p>
    </section>
  );
}

function MetaRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-stone-200 pb-3 last:border-b-0 last:pb-0">
      <span className="text-slate-500">{label}</span>
      <span className={mono ? 'font-mono text-right text-slate-900' : 'text-right text-slate-900'}>{value}</span>
    </div>
  );
}

function StatusPill({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: 'neutral' | 'warning' | 'success';
}) {
  const className =
    tone === 'warning'
      ? 'inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-900'
      : tone === 'success'
        ? 'inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-900'
        : 'inline-flex items-center rounded-full border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700';

  return <span className={className}>{children}</span>;
}

function PreviewPanel({
  previewSrc,
  onRefresh,
  isStale,
}: {
  previewSrc: string;
  onRefresh: () => void;
  isStale: boolean;
}) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-stone-200 bg-white shadow-[0_20px_60px_rgba(148,163,184,0.12)]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 px-5 py-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Saved view</p>
          <h3 className="mt-2 text-lg font-semibold text-slate-950">Live preview panel</h3>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            This frame shows the saved site output. Save content changes to push updates into the preview.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isStale ? <StatusPill tone="warning">Preview behind draft</StatusPill> : <StatusPill tone="success">Preview current</StatusPill>}
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400"
          >
            <FiRefreshCw className="h-3.5 w-3.5" />
            Refresh frame
          </button>
        </div>
      </div>

      <div className="aspect-[4/5] bg-stone-100">
        <iframe title="Generated site preview" src={previewSrc} className="h-full w-full border-0 bg-white" />
      </div>
    </section>
  );
}

function Panel({
  title,
  description,
  enabled,
  onToggle,
  changeCount,
  children,
}: {
  title: string;
  description: string;
  enabled?: boolean;
  onToggle?: (enabled: boolean) => void;
  changeCount?: number;
  children: React.ReactNode;
}) {
  const panelEnabled = enabled ?? true;
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="rounded-[28px] border border-stone-200 bg-white p-6 shadow-[0_20px_70px_rgba(148,163,184,0.12)]">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold">{title}</h2>
            {typeof changeCount === 'number' ? (
              changeCount > 0 ? <StatusPill tone="warning">{changeCount} fields changed</StatusPill> : <StatusPill tone="success">No field changes</StatusPill>
            ) : null}
          </div>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {onToggle ? <ToggleField label="Section enabled" checked={panelEnabled} onChange={onToggle} compact /> : null}
          <button
            type="button"
            onClick={() => setCollapsed((current) => !current)}
            className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-stone-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-400"
          >
            {collapsed ? 'Expand' : 'Collapse'}
            <FiChevronDown className={collapsed ? 'h-3.5 w-3.5' : 'h-3.5 w-3.5 rotate-180'} />
          </button>
        </div>
      </div>
      {!collapsed ? (
        <fieldset disabled={!panelEnabled} className={!panelEnabled ? 'space-y-4 opacity-50' : 'space-y-4'}>
          {children}
        </fieldset>
      ) : null}
    </section>
  );
}

function SlotCard({
  title,
  enabled,
  onToggle,
  actions,
  children,
}: {
  title: string;
  enabled: boolean;
  onToggle: (enabled: boolean) => void;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-3xl border border-stone-200 bg-stone-50/80 p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-900">{title}</p>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <ToggleField label="Enabled" checked={enabled} onChange={onToggle} compact />
        </div>
      </div>
      <fieldset disabled={!enabled} className={!enabled ? 'space-y-4 opacity-50' : 'space-y-4'}>
        {children}
      </fieldset>
    </div>
  );
}

function TextField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none ring-1 ring-transparent focus:border-sky-400 focus:ring-sky-200" />
    </label>
  );
}

function TextAreaField({ label, value, onChange, help }: { label: string; value?: string; onChange: (value: string) => void; help?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</span>
      <textarea value={value || ''} onChange={(e) => onChange(e.target.value)} className="min-h-[110px] w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none ring-1 ring-transparent focus:border-sky-400 focus:ring-sky-200" />
      {help ? <span className="text-xs leading-5 text-slate-500">{help}</span> : null}
    </label>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: Array<{ label: string; value: string }>; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] uppercase tracking-[0.2em] text-slate-500">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none ring-1 ring-transparent focus:border-sky-400 focus:ring-sky-200">
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function ToggleField({
  label,
  checked,
  onChange,
  compact,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  compact?: boolean;
}) {
  return (
    <label className={compact ? 'flex items-center gap-2 rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs text-slate-700' : 'flex items-center justify-between rounded-2xl border border-stone-300 bg-stone-50 px-4 py-3 text-sm text-slate-700'}>
      <span>{label}</span>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-sky-600" />
    </label>
  );
}

function InquiryStatusBadge({ status }: { status: GeneratedSiteInquiryStatus }) {
  if (status === 'resolved') {
    return <StatusPill tone="success">Resolved</StatusPill>;
  }

  if (status === 'read') {
    return <StatusPill tone="neutral">Read</StatusPill>;
  }

  return <StatusPill tone="warning">New</StatusPill>;
}