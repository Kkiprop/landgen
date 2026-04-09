import React from 'react';
import { FiLoader } from 'react-icons/fi';

export default function SiteLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950">
      <div className="flex flex-col items-center gap-3 rounded-3xl border border-slate-800 bg-slate-900/80 px-7 py-5 shadow-xl">
        <FiLoader className="h-6 w-6 animate-spin text-sky-400" />
        <p className="text-xs font-medium text-slate-200">Loading your generated site&hellip;</p>
      </div>
    </div>
  );
}
