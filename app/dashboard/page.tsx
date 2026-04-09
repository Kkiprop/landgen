'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FiArrowRight, FiExternalLink, FiImage, FiLayout, FiLock, FiRefreshCw } from 'react-icons/fi';
import PromptForm from '../prompt-form';

interface DashboardUser {
  id: string;
  email: string;
  name?: string;
}

interface DashboardSite {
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

interface UserImageMeta {
  id: string;
  name: string;
  alt: string;
}

function formatDate(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return 'Unknown date';
  }

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

export default function DashboardPage() {
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [sites, setSites] = useState<DashboardSite[]>([]);
  const [images, setImages] = useState<UserImageMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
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
    }
  }

  useEffect(() => {
    void loadDashboard();
  }, []);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/';
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-6 py-16 text-sm text-slate-500">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 shadow-sm">
          <FiRefreshCw className="h-4 w-4 animate-spin text-sky-500" />
          <span>Loading dashboard&hellip;</span>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <section className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-[0_24px_80px_rgba(148,163,184,0.14)]">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Authentication required</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950">Sign in to view your dashboard</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-600">
            Your dashboard lists generated sites, uploaded assets, preview links, and the form for creating a new site.
          </p>
          <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white">
            Go to sign in
            <FiArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 py-10">
      <section className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-[0_24px_80px_rgba(148,163,184,0.14)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Dashboard</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">{user.name || user.email}</h1>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">
              Manage your generated sites, review uploaded brand assets, and create new AI-generated landing pages from a structured brief.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => void loadDashboard()} className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:border-slate-400">
              <FiRefreshCw className="h-4 w-4" />
              Refresh
            </button>
            <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 hover:border-slate-400">
              Sign out
            </button>
          </div>
        </div>
        {error ? <p className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <StatCard label="Generated sites" value={String(sites.length)} detail="Preview and admin links stay attached to each site." icon={<FiLayout className="h-5 w-5" />} />
          <StatCard label="Uploaded assets" value={String(images.length)} detail="Uploaded images are available to the generation flow and dashboard." icon={<FiImage className="h-5 w-5" />} />
          <StatCard label="Admin access" value="Shared" detail="Site admin can use the same signed-in account flow from this dashboard." icon={<FiLock className="h-5 w-5" />} />
        </div>
      </section>

      <section className="grid gap-8 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(148,163,184,0.12)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Your sites</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">Previously generated projects</h2>
            </div>

            {sites.length === 0 ? (
              <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
                No generated sites yet. Use the form below to create your first site.
              </div>
            ) : (
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {sites.map((site) => (
                  <article key={site.id} className="rounded-[1.5rem] border border-slate-200 bg-slate-50/70 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-semibold text-slate-950">{site.name}</h3>
                        <p className="mt-1 text-xs uppercase tracking-[0.2em] text-slate-400">{formatDate(site.createdAt)}</p>
                      </div>
                      {site.template?.label ? <span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-slate-600">{site.template.label}</span> : null}
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <a href={site.previewUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white">
                        Preview
                        <FiExternalLink className="h-4 w-4" />
                      </a>
                      <a href={site.adminUrl} className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-slate-400">
                        Site admin
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(148,163,184,0.12)]">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Create a new site</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-950">Generate a new project</h2>
            </div>
            <div className="mt-6">
              <PromptForm />
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-[0_24px_80px_rgba(148,163,184,0.12)]">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">Asset library</p>
            <h2 className="mt-2 text-2xl font-semibold text-slate-950">Uploaded images</h2>
            {images.length === 0 ? (
              <div className="mt-6 rounded-[1.5rem] border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
                No uploaded images yet. Add them in the generation form to seed hero, about, team, and portfolio visuals.
              </div>
            ) : (
              <div className="mt-6 grid gap-3">
                {images.map((image, index) => (
                  <div key={`${image.id}-${index}`} className="flex items-center gap-4 rounded-[1.25rem] border border-slate-200 bg-slate-50/70 p-3">
                    <img src={`/api/user-images/${image.id}`} alt={image.alt || image.name} className="h-14 w-14 rounded-xl border border-slate-200 object-cover" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{image.name || 'Uploaded image'}</p>
                      <p className="mt-1 truncate text-xs text-slate-500">{image.alt || 'No alt text provided.'}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </section>
    </main>
  );
}

function StatCard({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: React.ReactNode }) {
  return (
    <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50/80 p-5">
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">{icon}</div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-slate-950">{value}</p>
      <p className="mt-2 text-sm leading-6 text-slate-600">{detail}</p>
    </article>
  );
}