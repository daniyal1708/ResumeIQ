import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, CalendarDays, FileText, Search, Upload } from 'lucide-react';
import SeekerLayout from '../components/common/SeekerLayout';
import { resumeApi } from '../api/resumeApi';

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

export default function AnalysesPage() {
  const [resumes, setResumes] = useState([]);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    resumeApi.list()
      .then((response) => {
        if (active) setResumes(response.data?.resumes || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load your resume analyses.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const visibleResumes = useMemo(() => {
    const search = query.trim().toLowerCase();
    return resumes.filter((resume) => {
      const hasAnalysis = Boolean(resume.analysis_id);
      const matchesFilter = filter === 'all' || (filter === 'analyzed' ? hasAnalysis : !hasAnalysis);
      const matchesQuery = !search || `${resume.original_filename} ${resume.version_no}`.toLowerCase().includes(search);
      return matchesFilter && matchesQuery;
    });
  }, [resumes, query, filter]);

  const analyzedCount = resumes.filter((resume) => resume.analysis_id).length;

  return (
    <SeekerLayout>
      <div className="observatory-page analyses-page space-y-6">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Your resume archive</p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Resume analyses</h1>
            <p className="mt-1 text-sm text-slate-500">Browse every uploaded version and open its full report.</p>
          </div>
          <Link to="/upload" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">
            <Upload className="h-4 w-4" /> Analyze a new version
          </Link>
        </header>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}

        {!error && (
          <>
            <section aria-label="Resume archive summary" className="archive-metrics">
              <ArchiveMetric label="Uploaded versions" value={resumes.length} />
              <ArchiveMetric label="Completed analyses" value={analyzedCount} />
              <ArchiveMetric label="Awaiting analysis" value={resumes.length - analyzedCount} />
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div>
                  <h2 className="font-bold text-slate-900">All resume versions</h2>
                  <p className="mt-1 text-xs text-slate-500">{visibleResumes.length} {visibleResumes.length === 1 ? 'version' : 'versions'} shown</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-[minmax(14rem,1fr)_auto]">
                  <label className="relative">
                    <span className="sr-only">Search uploaded resumes</span>
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search file name or version" className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
                  </label>
                  <label>
                    <span className="sr-only">Filter by analysis status</span>
                    <select value={filter} onChange={(event) => setFilter(event.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700">
                      <option value="all">All statuses</option>
                      <option value="analyzed">Analyzed</option>
                      <option value="pending">Pending</option>
                    </select>
                  </label>
                </div>
              </div>

              {loading ? (
                <div className="grid min-h-48 place-items-center text-sm text-slate-500" role="status">Loading your resume archive…</div>
              ) : visibleResumes.length ? (
                <div className="divide-y divide-slate-100">
                  {visibleResumes.map((resume) => (
                    <article key={resume.resume_id} className="flex flex-col gap-4 p-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><FileText className="h-5 w-5" /></span>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-slate-900">{resume.original_filename || `Resume version ${resume.version_no}`}</h3>
                          <p className="mt-1 text-xs text-slate-500">Version {resume.version_no} <span aria-hidden="true">·</span> <CalendarDays className="inline h-3.5 w-3.5 align-[-2px]" /> {formatDate(resume.uploaded_at)}</p>
                          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                            <BadgeCheck className={`h-3.5 w-3.5 ${resume.analysis_id ? 'text-emerald-600' : 'text-amber-500'}`} />
                            {resume.analysis_id ? `ATS readiness ${resume.ats_score == null ? '—' : `${Math.round(Number(resume.ats_score))}%`}` : 'Analysis pending'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-5 sm:justify-end">
                        <div className="text-right">
                          <p className="text-lg font-extrabold text-slate-900">{resume.quality_score == null ? '—' : Math.round(Number(resume.quality_score))}</p>
                          <p className="text-[11px] text-slate-500">Quality score</p>
                        </div>
                        {resume.analysis_id ? (
                          <Link to={`/analyses/${resume.analysis_id}`} className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-800 transition hover:bg-blue-50">
                            Open report <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : (
                          <span className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">Not ready</span>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="px-6 py-12 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-500"><FileText className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-bold text-slate-900">{resumes.length ? 'No versions match your filters' : 'No resumes uploaded yet'}</h3>
                  <p className="mt-1 text-sm text-slate-500">{resumes.length ? 'Clear the search or choose a different status.' : 'Upload your first resume to start a versioned analysis history.'}</p>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </SeekerLayout>
  );
}

function ArchiveMetric({ label, value }) {
  return (
    <article className="archive-metric">
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p>
    </article>
  );
}
