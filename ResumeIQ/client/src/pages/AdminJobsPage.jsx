import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Command, Plus, Search, Sparkles, X } from 'lucide-react';
import AdminLayout from '../components/common/AdminLayout';
import { adminApi } from '../api/adminApi';

const emptyJob = {
  title: '',
  company: '',
  category: '',
  description: '',
  minExperience: '0',
  status: 'OPEN',
  skills: []
};
const sampleSkills = new Set(['react', 'javascript', 'nodejs', 'sql', 'docker']);

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [skills, setSkills] = useState([]);
  const [aiConfigured, setAiConfigured] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editingJob, setEditingJob] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [form, setForm] = useState(emptyJob);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const searchRef = useRef(null);

  const loadData = async () => {
    const [jobResponse, skillResponse, aiResponse] = await Promise.all([
      adminApi.listJobs(),
      adminApi.listSkills(),
      adminApi.getAiStatus()
    ]);
    setJobs(jobResponse.data.jobs || []);
    setSkills(skillResponse.data.skills || []);
    setAiConfigured(Boolean(aiResponse.aiConfigured));
  };

  useEffect(() => {
    let active = true;
    loadData().catch((err) => { if (active) setError(err.message || 'Could not load benchmark data.'); });
    const handleShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleShortcut);
    return () => {
      active = false;
      window.removeEventListener('keydown', handleShortcut);
    };
  }, []);

  const filteredJobs = useMemo(() => jobs.filter((job) => {
    const matchesStatus = statusFilter === 'ALL' || job.status === statusFilter;
    const search = query.trim().toLowerCase();
    return matchesStatus && (!search || `${job.title} ${job.company} ${job.category || ''} ${(job.skills || []).map((skill) => skill.name).join(' ')}`.toLowerCase().includes(search));
  }), [jobs, query, statusFilter]);

  const sampleScore = useMemo(() => {
    if (!form.skills.length) return 0;
    const mandatory = form.skills.filter((skill) => skill.is_mandatory);
    const optional = form.skills.filter((skill) => !skill.is_mandatory);
    const coverage = (items) => items.length
      ? items.filter((item) => sampleSkills.has(skills.find((skill) => Number(skill.skill_id) === Number(item.skill_id))?.normalized_name)).length / items.length
      : 1;
    const exp = Math.min(1, 2 / Math.max(Number(form.minExperience) || 0, 1));
    return Math.round((coverage(mandatory) * 0.6 + coverage(optional) * 0.2 + exp * 0.2) * 100);
  }, [form.skills, form.minExperience, skills]);

  const openNewJob = () => {
    setEditingJob(null);
    setDrawerOpen(true);
    setForm(emptyJob);
    setErrors({});
    setError('');
    setNotice('');
  };

  const openEditor = (job) => {
    setEditingJob(job);
    setDrawerOpen(true);
    setForm({
      title: job.title || '',
      company: job.company || '',
      category: job.category || '',
      description: job.description || '',
      minExperience: String(job.min_experience ?? 0),
      status: job.status || 'OPEN',
      skills: (job.skills || []).map((skill) => ({ skill_id: skill.skill_id, is_mandatory: Boolean(skill.is_mandatory) }))
    });
    setErrors({});
    setError('');
  };

  const changeField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const toggleSkill = (skillId) => {
    setForm((current) => {
      const selected = current.skills.some((item) => Number(item.skill_id) === Number(skillId));
      return {
        ...current,
        skills: selected
          ? current.skills.filter((item) => Number(item.skill_id) !== Number(skillId))
          : [...current.skills, { skill_id: Number(skillId), is_mandatory: true }]
      };
    });
    setErrors((current) => ({ ...current, skills: undefined }));
  };

  const toggleSkillWeight = (skillId) => {
    setForm((current) => ({
      ...current,
      skills: current.skills.map((item) => Number(item.skill_id) === Number(skillId)
        ? { ...item, is_mandatory: !item.is_mandatory }
        : item)
    }));
  };

  const submitJob = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const nextErrors = {};
    if (!form.title.trim()) nextErrors.title = 'Enter a role title.';
    if (!form.company.trim()) nextErrors.company = 'Enter an organization.';
    if (!form.description.trim()) nextErrors.description = 'Add a role description.';
    if (!form.skills.length) nextErrors.skills = 'Select at least one benchmark skill.';
    if (!Number.isFinite(Number(form.minExperience)) || Number(form.minExperience) < 0) nextErrors.minExperience = 'Use zero or more years.';
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        minExperience: Number(form.minExperience),
        skills: form.skills.map((skill) => ({ ...skill, skill_id: Number(skill.skill_id) }))
      };
      if (editingJob) {
        await adminApi.updateJob(editingJob.job_id, payload);
        setNotice('Benchmark updated; affected match scores were refreshed.');
      } else {
        await adminApi.createJob(payload);
        setNotice('Benchmark created and matching seekers were notified where eligible.');
      }
      await loadData();
      setDrawerOpen(false);
    } catch (err) {
      setError(err.details?.fieldErrors ? Object.values(err.details.fieldErrors).join(' ') : err.message || 'Could not save this benchmark.');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = async (job, status) => {
    setError('');
    try {
      await adminApi.updateJob(job.job_id, {
        title: job.title,
        company: job.company,
        category: job.category,
        description: job.description,
        minExperience: job.min_experience,
        status,
        skills: (job.skills || []).map((skill) => ({ skill_id: skill.skill_id, is_mandatory: skill.is_mandatory }))
      });
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not update this benchmark.');
    }
  };

  const deleteJob = async (job) => {
    if (!window.confirm(`Delete “${job.title}” and its associated match records?`)) return;
    setError('');
    try {
      await adminApi.deleteJob(job.job_id);
      setJobs((current) => current.filter((item) => item.job_id !== job.job_id));
      setNotice('Benchmark removed.');
    } catch (err) {
      setError(err.message || 'Could not delete this benchmark.');
    }
  };

  return (
    <AdminLayout>
      <div className="observatory-page admin-studio">
        <header className="observatory-hero">
          <div><p className="telemetry-kicker">ADMIN / ROLE BENCHMARK CONTROL</p><h1>Benchmark studio</h1><p>Shape the job-skill vectors that power explainable 60 / 20 / 20 compatibility matches.</p></div>
          <div className={`ai-status-chip ${aiConfigured ? 'is-on' : 'is-off'}`}><Sparkles /> AI providers {aiConfigured ? 'online' : 'not configured'}</div>
        </header>

        {error && <div role="alert" className="studio-alert"><AlertCircle />{error}</div>}
        {notice && <div role="status" className="studio-notice"><Check />{notice}</div>}

        <section className="studio-toolbar">
          <label className="command-search"><Search /><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search role, company, skill…" /><kbd><Command /> K</kbd></label>
          <label className="observatory-select-label">Signal<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="ALL">All roles</option><option value="OPEN">Open</option><option value="CLOSED">Closed</option></select></label>
          <button type="button" className="observatory-primary-button" onClick={openNewJob}><Plus /> New benchmark</button>
        </section>

        <div className="studio-summary"><span><b>{jobs.length}</b> indexed roles</span><span><b>{jobs.filter((job) => job.status === 'OPEN').length}</b> open</span><span><b>{skills.length}</b> normalized skill vectors</span><span className="studio-score-legend">MATCH WEIGHTS <b>60% REQUIRED · 20% OPTIONAL · 20% EXPERIENCE</b></span></div>

        <section className="benchmark-matrix" aria-label="Job benchmark matrix">
          <div className="benchmark-matrix-head"><span>ROLE VECTOR</span><span>SKILL WEIGHTS</span><span>STATE</span><span>ACTIONS</span></div>
          {filteredJobs.length ? filteredJobs.map((job) => (
            <article key={job.job_id} className="benchmark-row">
              <div className="benchmark-role"><p className="telemetry-kicker">{job.category || 'UNCATEGORIZED'} / {job.company}</p><h2>{job.title}</h2><p>{job.min_experience || 0} years minimum · {job.skills?.length || 0} tagged skills</p></div>
              <div className="benchmark-tags">{(job.skills || []).map((skill) => <span key={skill.skill_id} className={skill.is_mandatory ? 'is-required' : 'is-optional'}>{skill.name}<small>{skill.is_mandatory ? 'REQ' : 'OPT'}</small></span>)}</div>
              <span className={`benchmark-state is-${job.status.toLowerCase()}`}>{job.status}</span>
              <div className="benchmark-actions"><button type="button" onClick={() => openEditor(job)}>Edit</button><button type="button" onClick={() => updateStatus(job, job.status === 'OPEN' ? 'CLOSED' : 'OPEN')}>{job.status === 'OPEN' ? 'Close' : 'Reopen'}</button><button type="button" onClick={() => deleteJob(job)}>Delete</button></div>
            </article>
          )) : <p className="observatory-empty-note">No benchmark roles match this filter. Create one to start scoring live compatibility.</p>}
        </section>

        {drawerOpen && (
          <div className="studio-scrim" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawerOpen(false); }}>
            <aside className="studio-drawer" role="dialog" aria-modal="true" aria-labelledby="studio-drawer-title">
              <header><div><p className="telemetry-kicker">{editingJob ? 'EDIT VECTOR / JOB' : 'NEW VECTOR / JOB'}</p><h2 id="studio-drawer-title">{editingJob ? 'Tune role benchmark' : 'Add role benchmark'}</h2></div><button type="button" aria-label="Close editor" onClick={() => setDrawerOpen(false)}><X /></button></header>
              <form onSubmit={submitJob} className="studio-form">
                <label>Role title<input value={form.title} onChange={(event) => changeField('title', event.target.value)} aria-invalid={Boolean(errors.title)} />{errors.title && <small>{errors.title}</small>}</label>
                <div className="studio-form-grid">
                  <label>Organization<input value={form.company} onChange={(event) => changeField('company', event.target.value)} aria-invalid={Boolean(errors.company)} />{errors.company && <small>{errors.company}</small>}</label>
                  <label>Category<input value={form.category} onChange={(event) => changeField('category', event.target.value)} placeholder="Engineering, Data…" /></label>
                </div>
                <label>Minimum experience (years)<input type="number" min="0" step="0.5" value={form.minExperience} onChange={(event) => changeField('minExperience', event.target.value)} />{errors.minExperience && <small>{errors.minExperience}</small>}</label>
                <label>Role description<textarea rows="4" value={form.description} onChange={(event) => changeField('description', event.target.value)} aria-invalid={Boolean(errors.description)} />{errors.description && <small>{errors.description}</small>}</label>
                <fieldset className="studio-skill-picker"><legend>Skill benchmark · click a tag to add/remove</legend><div>{skills.map((skill) => {
                  const selected = form.skills.find((item) => Number(item.skill_id) === Number(skill.skill_id));
                  return (
                    <span key={skill.skill_id} className={selected ? 'is-selected' : ''}>
                      <button type="button" onClick={() => toggleSkill(skill.skill_id)}>{selected ? <Check /> : <Plus />}{skill.name}</button>
                      {selected && <button type="button" className="weight-toggle" onClick={() => toggleSkillWeight(skill.skill_id)}>{selected.is_mandatory ? 'Required' : 'Optional'}</button>}
                    </span>
                  );
                })}</div>{errors.skills && <small>{errors.skills}</small>}</fieldset>
                <label>Listing status<select value={form.status} onChange={(event) => changeField('status', event.target.value)}><option value="OPEN">Open</option><option value="CLOSED">Closed</option></select></label>

                <section className="benchmark-preview"><p className="telemetry-kicker">SAMPLE PROFILE / LIVE WEIGHT PREVIEW</p><div><strong>{sampleScore}%</strong><span>estimated compatibility</span></div><p>Preview uses a fixed sample skill set; seeker scores use their own verified resume evidence.</p></section>
                <button type="submit" className="observatory-primary-button" disabled={saving}>{saving ? 'Saving vector…' : editingJob ? 'Save changes' : 'Create benchmark'}</button>
              </form>
            </aside>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
