import React, { useEffect, useState } from 'react';
import { AlertCircle, Layers } from 'lucide-react';
import AdminLayout from '../components/common/AdminLayout';
import { adminApi } from '../api/adminApi';

export default function AdminSkillsPage() {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    adminApi.listSkills()
      .then((response) => {
        if (active) setSkills(response.data?.skills || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load detected resume skills.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <AdminLayout>
      <div className="space-y-6">
        <header>
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Resume analysis</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Detected skill dictionary</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">This read-only reference supports resume parsing. Role recommendations and growth areas are generated from each seeker’s resume; admins no longer define skill requirements for individual job listings.</p>
        </header>

        {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-blue-700"><Layers className="h-4 w-4" /></span>
              <div>
                <h2 className="font-bold text-slate-900">Recognized skills</h2>
                <p className="text-xs text-slate-500">{loading ? 'Loading…' : `${skills.length} skills`}</p>
              </div>
            </div>
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500" role="status">Loading the skill dictionary…</div>
          ) : skills.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500"><th className="p-4">Skill</th><th className="p-4">Normalized form</th><th className="p-4">Category</th></tr></thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {skills.map((skill) => (
                    <tr key={skill.skill_id} className="transition-colors hover:bg-slate-50">
                      <td className="p-4 font-semibold text-slate-900">{skill.name}</td>
                      <td className="p-4 font-mono text-xs text-slate-500">{skill.normalized_name}</td>
                      <td className="p-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{skill.family}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : !error ? (
            <p className="p-8 text-center text-sm text-slate-500">No skills are currently available to recognize.</p>
          ) : null}
        </section>
      </div>
    </AdminLayout>
  );
}
