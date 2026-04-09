import React from 'react';
import { FiLoader } from 'react-icons/fi';

export default function DashboardLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white/80 px-5 py-3 shadow-sm">
        <FiLoader className="h-4 w-4 animate-spin text-sky-500" />
        <p className="text-xs font-medium text-slate-700">Loading your sites&hellip;</p>
      </div>
    </div>
  );
}
