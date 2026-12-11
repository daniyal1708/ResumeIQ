import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpenCheck, BrainCircuit, BriefcaseBusiness, Info, Search, Target, Upload } from 'lucide-react';
import SeekerLayout from '../components/common/SeekerLayout';
import { jobApi } from '../api/jobApi';
import SkillConstellation from '../components/common/SkillConstellation';

export default function SkillGapsPage() {
  const [result, setResult] = useState(null);
  const [gapReport, setGapReport] = useState(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([jobApi.getRecommendations(), jobApi.getSkillGaps()])
      .then(([recommendations, report]) => {
        if (!active) return;
        if (recommendations.status === 'fulfilled') setResult(recommendations.value.data);
        if (report.status === 'fulfilled') setGapReport(report.value.data);
        const failure = [recommendations, report].find((item) => item.status === 'rejected');
        if (failure?.status === 'rejected') setError(failure.reason?.message || 'Some skills guidance could not be loaded.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const recommendations = result?.recommendations || [];
  const gapClassification = gapReport?.classification || [];
  const resumeSkills = gapClassification.filter((skill) => skill.status !== 'MISSING');
  const skillGapDiagnostics = result?.skillGapDiagnostics || [];
  const growthAreas = useMemo(() => {
    const grouped = new Map();
    recommendations.forEach((role) => {
      (role.growthAreas || []).forEach((area) => {
        const key = area.trim().toLowerCase();
        if (!key) return;
        const existing = grouped.get(key) || { name: area.trim(), roles: [] };
        if (!existing.roles.includes(role.title)) existing.roles.push(role.title);
        grouped.set(key, existing);
      });
    });
    return [...grouped.values()].sort((a, b) => b.roles.length - a.roles.length || a.name.localeCompare(b.name));
  }, [recommendations]);
  const visibleAreas = growthAreas.filter((area) =>
    `${area.name} ${area.roles.join(' ')}`.toLowerCase().includes(query.trim().toLowerCase())
  );
  const evidenceSkillCount = Math.max(
    new Set(recommendations.flatMap((role) => role.evidenceSkills || [])).size,
    resumeSkills.length
  );
  const highPriorityCount = growthAreas.filter((area) => area.roles.length > 1).length;
  const maximumRoleCount = Math.max(...growthAreas.map((area) => area.roles.length), 1);

  if (loading) {
    return (
      <SeekerLayout>
        <div className="grid min-h-72 place-items-center text-sm text-slate-500" role="status">
          <span className="flex items-center gap-3"><span className="h-5 w-5 animate-spin rounded-full border-2 border-[#315a48] border-t-emerald-400" /> Building your skills development plan…</span>
        </div>
      </SeekerLayout>
    );
  }

  return (
    <SeekerLayout>
      <div className="observatory-page space-y-6">
        <header className="observatory-hero">
          <div><h1>Skill gaps &amp; growth areas</h1><p>Separate resume evidence from partial signals and gaps across curated role benchmarks—not live vacancies.</p></div>
          <Link to="/jobs" className="observatory-quiet-button"><BriefcaseBusiness className="h-4 w-4" /> Tailor to a role</Link>
        </header>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}

        {result?.source === 'SKILL_BASED_FALLBACK' && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{result.message} You can still review the resume evidence and curated role benchmarks below.</p>
          </div>
        )}

        {!error && result?.hasResume === false && (
          <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center shadow-sm">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-lg border border-[#315a48] bg-[#10221a] text-emerald-300"><Upload className="h-6 w-6" /></span>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Upload a resume to find your skill gaps</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">ResumeIQ needs your experience and skills before it can suggest what to learn next.</p>
            <Link to="/upload" className="observatory-primary-button mt-5 inline-flex items-center gap-2">
              <Upload className="h-4 w-4" /> Upload a resume
            </Link>
          </section>
        )}

        {(result?.hasResume || gapReport?.hasResume) && (
          <>
            {recommendations.length > 0 && (
              <>
                <SkillConstellation
                  roles={recommendations}
                  skills={resumeSkills}
                  growthSkills={(gapReport?.rankedMissing || []).map((skill) => skill.name)}
                />
                <section aria-label="Skill development summary" className="skill-metrics">
                  <SummaryMetric label="Unique growth areas" value={growthAreas.length} detail="Skills suggested to develop" icon={Target} tone="accent" />
                  <SummaryMetric label="Role directions reviewed" value={recommendations.length} detail="Based on your latest resume" icon={BriefcaseBusiness} tone="neutral" />
                  <SummaryMetric label="Evidence skills found" value={evidenceSkillCount} detail="Skills already shown in your resume" icon={BookOpenCheck} tone="teal" />
                </section>
              </>
            )}

            <section className="observatory-surface gap-diagnostic-panel">
              <div className="observatory-section-head"><div><h2>Evidence and missing bridges</h2><p>Missing skills are ranked by how often they appear in role benchmarks.</p></div></div>
              {gapClassification.length ? (
                <div className="gap-node-grid">
                  {gapClassification.map((skill) => (
                    <article key={skill.skill_id} className={`gap-node is-${skill.status.toLowerCase()}`}>
                      <span className="gap-node-orbit" aria-hidden="true" />
                      <div><h3>{skill.name}</h3><p>{skill.status === 'EXISTING' ? 'Verified in resume' : skill.status === 'PARTIAL' ? 'Partial evidence' : 'Missing from resume'}</p></div>
                      {skill.status === 'MISSING' && <strong>{skill.openJobCount || gapReport?.rankedMissing?.find((item) => item.skill_id === skill.skill_id)?.openJobCount || 0}<small> role benchmarks</small></strong>}
                    </article>
                  ))}
                </div>
              ) : <p className="observatory-empty-note">No role benchmark data is available yet. Administrators can add benchmark roles.</p>}
            </section>

            {gapReport?.roadmap?.length > 0 && (
              <section className="space-y-3">
                <div className="observatory-section-head"><div><h2>Bridge plan</h2><p>Focused topics and one portfolio exercise for each frequently requested missing skill.</p></div></div>
                <div className="bridge-plan-grid">
                  {gapReport.roadmap.map((item) => (
                    <article key={item.skill_id} className="bridge-plan-card">
                      <span className="bridge-rank">0{item.rank}</span><h3>{item.name}</h3>
                      <ul>{item.learningTopics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
                      <p className="bridge-project"><strong>Mini-project</strong>{item.miniProject}</p>
                      <p className="bridge-benchmark-count">{item.openJobCount} role benchmark references</p>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {skillGapDiagnostics.length > 0 && (
              <section className="observatory-surface gap-diagnostic-panel">
                <div className="observatory-section-head"><div><h2>Personalized gap diagnostics</h2></div></div>
                <div className="ai-gap-grid">{skillGapDiagnostics.map((gap) => <article key={gap.skill}><span>{gap.priority} PRIORITY</span><h3>{gap.skill}</h3><p>{gap.reason}</p><small>{gap.affectedRoles?.join(' · ')}</small></article>)}</div>
              </section>
            )}

            {growthAreas.length > 0 ? (
              <>
                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-emerald-300">Prioritized by role relevance</p>
                      <h2 className="mt-1 font-bold text-slate-900">Skills mentioned across your role directions</h2>
                      <p className="mt-1 text-xs text-slate-500">A bar counts how many suggested roles identify this as an area to develop.</p>
                    </div>
                    <label className="relative block w-full sm:max-w-xs">
                      <span className="sr-only">Search growth areas</span>
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search skills or roles" className="w-full rounded-md border border-[#29333f] bg-[#0a0e13] py-2.5 pl-9 pr-3 text-sm text-[#f1f5f9] focus:border-[#10b981]" />
                    </label>
                  </div>

                  <div className="mt-6 space-y-4" aria-label="Suggested skill growth areas by number of roles">
                    {visibleAreas.length ? visibleAreas.map((area) => (
                      <div key={area.name} className="grid grid-cols-[minmax(7rem,0.8fr)_minmax(0,1.5fr)_2.5rem] items-center gap-3">
                        <span className="truncate text-xs font-semibold text-slate-700" title={area.name}>{area.name}</span>
                        <div className="h-2 overflow-hidden bg-[#1d2631]" aria-label={`${area.roles.length} role directions`}>
                          <div className="h-full bg-[#10b981] transition-all duration-700" style={{ width: `${(area.roles.length / maximumRoleCount) * 100}%` }} />
                        </div>
                        <span className="text-right text-xs font-bold tabular-nums text-slate-700">{area.roles.length}</span>
                      </div>
                    )) : (
                      <p className="rounded-xl bg-slate-50 p-5 text-center text-sm text-slate-500">No growth areas match that search.</p>
                    )}
                  </div>
                </section>

                <section className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Your focus areas</h2>
                    <p className="mt-1 text-sm text-slate-500">These are suggestions to explore—not mandatory qualifications.</p>
                  </div>
                  <div className="growth-area-list">
                    {visibleAreas.map((area, index) => (
                      <article key={area.name} className="interactive-card rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3">
                            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#315a48] text-sm font-bold text-emerald-300">{index + 1}</span>
                            <div>
                              <h3 className="font-bold text-slate-900">{area.name}</h3>
                              <p className="mt-1 text-xs text-slate-500">Suggested for {area.roles.length} {area.roles.length === 1 ? 'role direction' : 'role directions'}</p>
                            </div>
                          </div>
                          {area.roles.length > 1 && <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">High relevance</span>}
                        </div>
                        <div className="mt-4 border-t border-slate-100 pt-3">
                          <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Related directions</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {area.roles.map((role) => <span key={role} className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">{role}</span>)}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {highPriorityCount > 0 && (
                  <p className="workspace-notice">
                    <strong>{highPriorityCount} skill areas</strong> appear across more than one suggested direction. Consider prioritizing these when planning your learning.
                  </p>
                )}
              </>
            ) : (
              <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                <h2 className="font-bold text-slate-900">No specific growth areas were identified</h2>
                <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">
                  {result?.source === 'GEMINI' || result?.source === 'GROQ'
                    ? 'Review the role suggestions and keep your resume evidence current. You can upload a revised version any time.'
                    : 'Configure an AI provider to generate personalized skill-gap guidance for your recommended roles.'}
                </p>
                <Link to="/jobs" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900">Review career directions <ArrowRight className="h-4 w-4" /></Link>
              </section>
            )}
          </>
        )}

        {result?.hasResume && recommendations.length === 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
            <h2 className="font-bold text-slate-900">We need more resume evidence</h2>
            <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-500">No role directions were available to compare. Add clear experience, project, and skill details, then upload an updated resume.</p>
            <Link to="/upload" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900">Upload an updated resume <ArrowRight className="h-4 w-4" /></Link>
          </section>
        )}

        <footer className="workspace-disclaimer">
          Skill development suggestions are based on resume evidence and curated role benchmarks, not verified vacancies or a guaranteed career path. Choose learning goals that match your interests and local opportunities.
        </footer>
      </div>
    </SeekerLayout>
  );
}

function SummaryMetric({ label, value, detail, icon: Icon, tone }) {
  const tones = {
    accent: 'is-accent',
    neutral: 'is-neutral',
    teal: 'is-teal'
  };
  return (
    <article className={`skill-metric ${tones[tone]}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">{value}</p>
        </div>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="mt-2 text-[11px] text-slate-500">{detail}</p>
    </article>
  );
}
