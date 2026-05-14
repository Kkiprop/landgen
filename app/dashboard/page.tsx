'use client';

import { useEffect } from 'react';
import PromptForm from '../prompt-form';
import { useDashboardData } from './dashboard-shell';

export default function DashboardPage() {
  const { images } = useDashboardData();

  useEffect(() => {
    function scrollToPromptBuilder() {
      if (window.location.hash !== '#prompt-builder') {
        return;
      }

      document.getElementById('prompt-builder')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    scrollToPromptBuilder();
    window.addEventListener('hashchange', scrollToPromptBuilder);

    return () => window.removeEventListener('hashchange', scrollToPromptBuilder);
  }, []);

  return (
    <section id="prompt-builder" className="scroll-mt-6 border border-slate-200 bg-white p-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">New project</p>
          <h2 className="mt-2 text-xl font-semibold text-slate-950">Prompt builder</h2>
        </div>
        <span className="border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-500">
          Assets available: {images.length}
        </span>
      </div>
      <PromptForm />
    </section>
  );
}