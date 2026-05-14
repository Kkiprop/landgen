'use client';

import { FiExternalLink } from 'react-icons/fi';
import { useDashboardData } from '../dashboard-shell';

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

export default function DashboardSitesPage() {
  const { sites } = useDashboardData();

  return (
    <section className="border border-slate-200 bg-white p-6">
      {sites.length === 0 ? (
        <div className="border border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-sm text-slate-500">
          No sites yet.
        </div>
      ) : (
        <div className="space-y-3">
          {sites.map((site) => (
            <article key={site.id} className="border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-base font-semibold text-slate-950">{site.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">{formatDate(site.createdAt)}</p>
                </div>
                {site.template?.label ? <span className="border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600">{site.template.label}</span> : null}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={site.previewUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-slate-900 px-3.5 py-2 text-sm font-medium text-white">
                  Preview
                  <FiExternalLink className="h-4 w-4" />
                </a>
                <a href={site.adminUrl} className="inline-flex items-center gap-2 border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:border-slate-400">
                  Admin
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
