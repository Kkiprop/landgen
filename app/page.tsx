'use client';

import Link from 'next/link';
import { FiArrowRight, FiLayers, FiZap } from 'react-icons/fi';
import { HiOutlineSparkles } from 'react-icons/hi2';
import dynamic from 'next/dynamic';
import React, { useEffect, useState } from 'react';
import UserSignUpForm from './user-signup-form';

const UserSignInForm = dynamic(() => import('./user-signin-form'), {
  ssr: false,
});

function useUserSession() {
  const [user, setUser] = useState<null | { id: string; email: string; name?: string }>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'same-origin' })
      .then(res => (res.ok ? res.json() : Promise.reject()))
      .then(data => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  return { user, loading };
}

export default function HomePage() {
  const { user, loading } = useUserSession();
  const [showSignUp, setShowSignUp] = useState(false);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.reload();
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-2 py-10">
      <section className="relative overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/88 p-8 shadow-[0_28px_80px_rgba(148,163,184,0.2)] backdrop-blur">
        <div className="absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_top_left,_rgba(14,165,233,0.16),_transparent_55%),_radial-gradient(circle_at_top_right,_rgba(250,204,21,0.14),_transparent_45%)]" />
        <div className="relative space-y-8">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium uppercase tracking-[0.24em] text-sky-700">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] tracking-[0.22em] text-sky-700">
              <HiOutlineSparkles className="h-4 w-4" />
              GPT-5.4 + Gemini
            </span>
            <span className="text-slate-400">Live landing-page generation studio</span>
          </div>
          <div className="max-w-3xl space-y-5">
            <h1 className="font-serif text-4xl leading-tight tracking-[-0.04em] text-slate-900 md:text-5xl">
              Generate editable landing pages from a structured brief, then manage them from one dashboard.
            </h1>
            <p className="max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
              Sign in, upload assets, generate a full site with Gemini, and keep your previews, admin links, and brand assets attached to your account.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <FeatureCard
              icon={<FiLayers className="h-5 w-5" />}
              title="Structured brief"
              body="Business details, selected sections, and uploaded imagery feed the AI generation pipeline directly."
            />
            <FeatureCard
              icon={<FiZap className="h-5 w-5" />}
              title="Prompt to preview"
              body="Generate a full page, editable content, and live preview links from one submission."
            />
            <FeatureCard
              icon={<FiArrowRight className="h-5 w-5" />}
              title="Dashboard workflow"
              body="Your sites and assets stay tied to your account so you can revisit, preview, and administer them later."
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <Link
              href="/site/5a80d160-eccf-4188-a03b-4b174831dcd6"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 font-medium text-slate-900 transition hover:border-sky-300 hover:text-sky-700"
            >
              View a generated example
              <FiArrowRight className="h-4 w-4" />
            </Link>
            <span className="text-xs uppercase tracking-[0.24em] text-slate-400">Default output is light mode unless the brief explicitly asks for dark styling.</span>
          </div>
        </div>
      </section>
      <section className="flex w-full items-stretch">
        <div className="relative w-full overflow-hidden rounded-[2rem] border border-slate-200/80 bg-white/92 p-6 shadow-[0_28px_80px_rgba(148,163,184,0.18)] backdrop-blur">
          <div className="absolute inset-x-0 top-0 h-28 bg-[linear-gradient(135deg,_rgba(14,165,233,0.12),_rgba(250,204,21,0.06))]" />
          <div className="relative">
            {loading ? (
              <div className="py-12 text-center text-slate-500">Checking authentication…</div>
            ) : user ? (
              <div className="space-y-5 rounded-[1.5rem] border border-slate-200 bg-slate-50/70 p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">Signed in</p>
                <h2 className="text-2xl font-semibold text-slate-950">Continue in your dashboard</h2>
                <p className="text-sm leading-7 text-slate-600">
                  Open your workspace to create a new site, browse previous projects, and jump straight into preview or site admin.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link href="/dashboard" className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white">
                    Open dashboard
                    <FiArrowRight className="h-4 w-4" />
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 hover:border-slate-400"
                    type="button"
                  >
                    Log out
                  </button>
                </div>
              </div>
            ) : (
              <>
                <UserSignInForm onSuccess={() => { window.location.href = '/dashboard'; }} />
                <div className="mt-4 text-center text-sm text-slate-600">
                  New here?{' '}
                  <span
                    className="underline cursor-pointer text-sky-700"
                    tabIndex={0}
                    onClick={() => setShowSignUp(true)}
                  >
                    Sign up for an account
                  </span>
                </div>
                {showSignUp && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
                    <div className="bg-white rounded-2xl shadow-xl p-6 relative w-full max-w-md">
                      <button
                        className="absolute top-2 right-2 text-slate-400 hover:text-slate-700 text-xl"
                        onClick={() => setShowSignUp(false)}
                        aria-label="Close sign up"
                      >
                        ×
                      </button>
                      <UserSignUpForm
                        onSuccess={() => {
                          setShowSignUp(false);
                          window.location.href = '/dashboard';
                        }}
                      />
                      <div className="mt-4 text-center text-sm text-slate-600">
                        Already have an account?{' '}
                        <span
                          className="underline cursor-pointer text-sky-700"
                          tabIndex={0}
                          onClick={() => setShowSignUp(false)}
                        >
                          Sign in
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/90 px-4 py-3 text-xs leading-6 text-slate-600">
              <p className="font-semibold uppercase tracking-[0.2em] text-slate-500">Flow</p>
              <p className="mt-1">
                Brief in, generated component and editable content out. Each run is stored under <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-700">generated/&lt;id&gt;</code> and published at <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-slate-700">/site/&lt;id&gt;</code>.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
} // ✅ FIX: close HomePage properly


/* ================= Feature Card ================= */

function FeatureCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <article className="rounded-[1.5rem] border border-slate-200 bg-slate-50/85 p-5 text-slate-700 shadow-[0_12px_35px_rgba(148,163,184,0.12)]">
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white">
        {icon}
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">{body}</p>
    </article>
  );
}