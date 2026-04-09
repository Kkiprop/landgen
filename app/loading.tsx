import React from 'react';
import { FiLoader } from 'react-icons/fi';

export default function RootLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="flex flex-col items-center gap-4 rounded-3xl border border-slate-800 bg-slate-900/80 px-8 py-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-400 ring-1 ring-sky-500/30">
            <FiLoader className="h-5 w-5 animate-spin" />
          </span>
          <div className="flex flex-col">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Loading Builder</p>
            <p className="text-sm font-medium text-slate-100">Preparing your workspace&hellip;</p>
          </div>
        </div>
      </div>
    </div>
  );
}
