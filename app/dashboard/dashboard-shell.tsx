'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import React, { createContext, useContext, useEffect, useMemo, useState, useTransition } from 'react';
import { FiArrowRight, FiFileText, FiGrid, FiImage, FiLayout, FiLoader, FiLogOut, FiPlusSquare, FiRefreshCw, FiSearch, FiSettings } from 'react-icons/fi';

export interface DashboardUser {
  id: string;
  email: string;
  name?: string;
}

export interface DashboardSite {
  id: string;
  name: string;
  createdAt: string;
  previewUrl: string;
  adminUrl: string;
  template?: {
    id: string;
    label: string;
    source: 'user' | 'auto';
  };
}

export interface UserImageMeta {
  id: string;
  filename: string;
  mimetype?: string;
  name: string;
  alt: string;
}

type ActiveNav = 'overview' | 'sites' | 'assets';

interface DashboardContextValue {
  user: DashboardUser;
  sites: DashboardSite[];
  images: UserImageMeta[];
  error: string | null;
  refreshing: boolean;
  uploading: boolean;
  busyImageId: string | null;
  refreshDashboard: () => Promise<void>;
  logout: () => Promise<void>;
  uploadImage: (file: File, name: string, alt: string) => Promise<void>;
  deleteImage: (imageId: string) => Promise<void>;
  setError: (value: string | null) => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

function getDashboardMeta(pathname: string): { activeNav: ActiveNav; title: string; subtitle: string; sectionLabel: string } {
  if (pathname.startsWith('/dashboard/sites')) {
    return {
      activeNav: 'sites',
      title: 'Recent sites',
      subtitle: 'Browse generated projects and jump directly into preview or admin.',
      sectionLabel: 'Projects',
    };
  }

  if (pathname.startsWith('/dashboard/assets')) {
    return {
      activeNav: 'assets',
      title: 'Assets',
      subtitle: 'Upload and remove media available to your generated sites.',
      sectionLabel: 'Assets',
    };
  }

  return {
    activeNav: 'overview',
    title: 'Create site',
    subtitle: 'Build a new landing page from a structured prompt.',
    sectionLabel: 'New project',
  };
}

export function DashboardLoadingState() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-12 text-sm text-slate-500">
      <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2">
        <FiRefreshCw className="h-4 w-4 animate-spin text-sky-500" />
        <span>Loading dashboard&hellip;</span>
      </div>
    </main>
  );
}

export function DashboardSignedOutState() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <section className="rounded-3xl border border-slate-200 bg-white p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Authentication required</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">Sign in to open your workspace</h1>
        <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white">
          Go to sign in
          <FiArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </main>
  );
}

export function DashboardLayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '/dashboard';
  const meta = useMemo(() => getDashboardMeta(pathname), [pathname]);

  const [user, setUser] = useState<DashboardUser | null>(null);
  const [sites, setSites] = useState<DashboardSite[]>([]);
  const [images, setImages] = useState<UserImageMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [busyImageId, setBusyImageId] = useState<string | null>(null);

  async function loadDashboard(showFullLoader = false) {
    if (showFullLoader) {
      setLoading(true);
    } else {
      setRefreshing(true);
    }
    setError(null);

    try {
      const [meRes, sitesRes, imagesRes] = await Promise.all([
        fetch('/api/auth/me', { cache: 'no-store' }),
        fetch('/api/user-sites', { cache: 'no-store' }),
        fetch('/api/user-images', { cache: 'no-store' }),
      ]);

      if (meRes.status === 401) {
        setUser(null);
        setSites([]);
        setImages([]);
        return;
      }

      if (!meRes.ok) {
        throw new Error('Failed to load your session.');
      }

      const meData = await meRes.json();
      setUser(meData.user || null);

      if (sitesRes.ok) {
        const siteData = await sitesRes.json();
        setSites(Array.isArray(siteData.sites) ? siteData.sites : []);
      } else {
        setSites([]);
      }

      if (imagesRes.ok) {
        const imageData = await imagesRes.json();
        setImages(Array.isArray(imageData.images) ? imageData.images : []);
      } else {
        setImages([]);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load dashboard.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    void loadDashboard(true);
  }, []);

  async function refreshDashboard() {
    await loadDashboard(false);
  }

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  async function uploadImage(file: File, name: string, alt: string) {
    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const uploadRes = await fetch('/api/user-images/upload', {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error('Upload failed');
      }

      const data = await uploadRes.json();
      const nextImages = [
        ...images,
        {
          id: data.id,
          filename: data.filename,
          mimetype: data.mimetype,
          name,
          alt,
        },
      ];

      setImages(nextImages);

      const syncRes = await fetch('/api/user-images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images: nextImages }),
      });

      if (!syncRes.ok) {
        throw new Error('Failed to save image metadata');
      }
    } catch (err: any) {
      setError(err?.message || 'Image upload failed.');
      await loadDashboard(false);
    } finally {
      setUploading(false);
    }
  }

  async function deleteImage(imageId: string) {
    setBusyImageId(imageId);
    setError(null);

    try {
      const res = await fetch(`/api/user-images/${imageId}`, { method: 'DELETE' });
      if (!res.ok) {
        throw new Error('Failed to delete asset');
      }

      setImages((current) => current.filter((image) => image.id !== imageId));
    } catch (err: any) {
      setError(err?.message || 'Failed to delete asset.');
    } finally {
      setBusyImageId(null);
    }
  }

  const contextValue = useMemo<DashboardContextValue | null>(() => {
    if (!user) {
      return null;
    }

    return {
      user,
      sites,
      images,
      error,
      refreshing,
      uploading,
      busyImageId,
      refreshDashboard,
      logout,
      uploadImage,
      deleteImage,
      setError,
    };
  }, [user, sites, images, error, refreshing, uploading, busyImageId]);

  if (loading) {
    return <DashboardLoadingState />;
  }

  if (!user || !contextValue) {
    return <DashboardSignedOutState />;
  }

  return (
    <DashboardContext.Provider value={contextValue}>
      <main className="flex min-h-[calc(100vh+4rem)] w-[calc(100%+2rem)] flex-col self-stretch bg-slate-100 -mx-4 -my-8">
        <section className="flex h-screen flex-col overflow-hidden bg-slate-100">
          <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center bg-slate-900 text-white">
                <FiGrid className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Landgen</p>
                <h1 className="text-base font-semibold text-slate-950">Dashboard</h1>
              </div>
            </div>

            <div className="flex min-w-[16rem] flex-1 items-center justify-end gap-3 lg:max-w-xl">
              <div className="hidden flex-1 items-center gap-2 border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
                <FiSearch className="h-4 w-4 text-slate-400" />
                <span className="text-sm text-slate-400">Search sites and assets</span>
              </div>
              <button type="button" onClick={() => void refreshDashboard()} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:border-slate-400 disabled:opacity-60" disabled={refreshing}>
                {refreshing ? <FiLoader className="h-4 w-4 animate-spin" /> : <FiRefreshCw className="h-4 w-4" />}
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
              <button type="button" onClick={() => void logout()} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:border-slate-400">
                <FiLogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>

          <div className="grid min-h-0 flex-1 overflow-hidden lg:grid-cols-[240px_minmax(0,1fr)]">
            <aside className="hidden border-r border-slate-200 bg-white lg:block lg:h-full lg:overflow-y-auto">
              <div className="sticky top-0 p-5">
                <div>
                  <p className="text-sm font-semibold text-slate-950">{user.name || 'Workspace'}</p>
                  <p className="mt-1 text-xs text-slate-500">{user.email}</p>
                </div>

                <nav className="mt-6 space-y-2">
                  <SidebarLink href="/dashboard" label="Overview" icon={<FiGrid className="h-4 w-4" />} active={meta.activeNav === 'overview'} />
                  <SidebarLink href="/dashboard/sites" label="Sites" icon={<FiLayout className="h-4 w-4" />} badge={String(sites.length)} active={meta.activeNav === 'sites'} />
                  <SidebarLink href="/dashboard/assets" label="Assets" icon={<FiImage className="h-4 w-4" />} badge={String(images.length)} active={meta.activeNav === 'assets'} />
                  <SidebarLink href="/dashboard" label="Briefs" icon={<FiFileText className="h-4 w-4" />} />
                  <SidebarLink href="/dashboard" label="Settings" icon={<FiSettings className="h-4 w-4" />} />
                </nav>

                <div className="mt-8 border border-slate-200 bg-slate-50 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">Quick action</p>
                  <SidebarLink href="/dashboard#prompt-builder" label="New site" icon={<FiPlusSquare className="h-4 w-4" />} compact />
                </div>
              </div>
            </aside>

            <div className="min-h-0 overflow-y-auto p-6">
              <div className="space-y-4">
                <section className="border border-slate-200 bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{meta.sectionLabel}</p>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">{meta.title}</h2>
                      <p className="mt-1 text-sm text-slate-500">{meta.subtitle}</p>
                    </div>
                    <div className="flex gap-3">
                      <MetricTile label="Sites" value={String(sites.length)} icon={<FiLayout className="h-4 w-4" />} />
                      <MetricTile label="Assets" value={String(images.length)} icon={<FiImage className="h-4 w-4" />} />
                    </div>
                  </div>
                  {error ? <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
                </section>

                {children}
              </div>
            </div>
          </div>
        </section>
      </main>
    </DashboardContext.Provider>
  );
}

export function useDashboardData() {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error('useDashboardData must be used within DashboardLayoutShell.');
  }

  return context;
}

function SidebarLink({ href, label, icon, badge, active = false, compact = false }: { href: string; label: string; icon: React.ReactNode; badge?: string; active?: boolean; compact?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const navigating = isPending && pathname !== href;
  const className = compact
    ? 'mt-3 flex w-full items-center justify-between bg-slate-900 px-4 py-2.5 text-sm font-medium text-white'
    : active
      ? 'flex w-full items-center justify-between border-l-2 border-slate-900 bg-slate-100 px-3 py-2.5 text-sm font-medium text-slate-950'
      : 'flex w-full items-center justify-between px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50';

  return (
    <button
      type="button"
      onClick={() => {
        if (pathname === href) {
          return;
        }
        startTransition(() => router.push(href));
      }}
      className={className}
      disabled={navigating}
    >
      <span className="flex items-center gap-3">
        {navigating ? <FiLoader className="h-4 w-4 animate-spin" /> : icon}
        {label}
      </span>
      {badge ? (
        <span className={active ? 'border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700' : compact ? 'border border-white/20 bg-white/10 px-2 py-0.5 text-[11px] text-white' : 'border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-500'}>
          {badge}
        </span>
      ) : null}
    </button>
  );
}

function MetricTile({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <article className="flex min-w-[7rem] items-center justify-between border border-slate-200 bg-slate-50 px-4 py-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-slate-950">{value}</p>
      </div>
      <div className="inline-flex h-9 w-9 items-center justify-center border border-slate-200 bg-white text-slate-700">{icon}</div>
    </article>
  );
}
