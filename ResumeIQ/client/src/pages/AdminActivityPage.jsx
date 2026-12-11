import React, { useState, useEffect } from 'react';
import AdminLayout from '../components/common/AdminLayout';
import { adminApi } from '../api/adminApi';
import { Users, FileText, BarChart3, Layers } from 'lucide-react';

export default function AdminActivityPage() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await adminApi.getActivity();
        setMetrics(res.data);
      } catch (err) {
        setError(err.message || 'Could not load platform activity.');
      } finally { setLoading(false); }
    }
    load();
  }, []);

  if (loading) return <AdminLayout><div className="text-slate-400">Loading activity...</div></AdminLayout>;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Platform activity</h1>
          <p className="mt-1 text-sm text-slate-500">A current overview of ResumeIQ users, resumes, analyses, and detected skills.</p>
        </div>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}

        <section className="admin-metric-strip" aria-label="Platform activity metrics">
          <article>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Total users</span>
              <Users className="w-5 h-5 text-emerald-500"/>
            </div>
            <p className="text-3xl font-black text-slate-900">{metrics?.totalUsers || 0}</p>
          </article>

          <article>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Uploaded resumes</span>
              <FileText className="w-5 h-5 text-emerald-600"/>
            </div>
            <p className="text-3xl font-black text-slate-900">{metrics?.totalResumes || 0}</p>
          </article>

          <article>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Analyses performed</span>
              <BarChart3 className="w-5 h-5 text-emerald-500"/>
            </div>
            <p className="text-3xl font-black text-slate-900">{metrics?.totalAnalyses || 0}</p>
          </article>

          <article>
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">Detected skill terms</span>
              <Layers className="w-5 h-5 text-emerald-500"/>
            </div>
            <p className="text-3xl font-black text-slate-900">{metrics?.totalSkillsCount || 0}</p>
          </article>
        </section>
      </div>
    </AdminLayout>
  );
}
