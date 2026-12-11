import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, Download, FileText, Info, LoaderCircle, Sparkles, TriangleAlert } from 'lucide-react';
import SeekerLayout from '../components/common/SeekerLayout';
import SkillConstellation from '../components/common/SkillConstellation';
import AtsStudio from '../components/analysis/AtsStudio';
import { jobApi } from '../api/jobApi';
import { resumeApi } from '../api/resumeApi';

const checklistLabels = {
  headings: 'Standard section headings',
  contact: 'Contact details are present',
  noTables: 'Simple, ATS-readable layout',
  readable: 'Text length and document size'
};
const EMPTY_WEAKNESSES = [];

function displayText(item) {
  if (typeof item === 'string') return item;
  return item?.label || item?.name || item?.content || '';
}

export default function AnalysisResultPage() {
  const { id } = useParams();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [downloading, setDownloading] = useState(false);
  const [generatingSuggestions, setGeneratingSuggestions] = useState(false);
  const [suggestionNotice, setSuggestionNotice] = useState('');
  const [activeView, setActiveView] = useState('analysis');
  const [careerMap, setCareerMap] = useState(null);
  const [skillGapMap, setSkillGapMap] = useState(null);
  const [careerMapError, setCareerMapError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    resumeApi.getAnalysis(id)
      .then((response) => { if (active) setDetails(response.data); })
      .catch((err) => { if (active) setError(err.message || 'Unable to load this analysis.'); })
      .finally(() => { if (active) setLoading(false); });
    Promise.allSettled([jobApi.getRecommendations(), jobApi.getSkillGaps()])
      .then(([careerResponse, gapResponse]) => {
        if (!active) return;
        if (careerResponse.status === 'fulfilled') setCareerMap(careerResponse.value.data);
        if (gapResponse.status === 'fulfilled') setSkillGapMap(gapResponse.value.data);
        if (careerResponse.status === 'rejected' || gapResponse.status === 'rejected') {
          setCareerMapError('Some career-map signals could not be loaded.');
        }
      });
    return () => { active = false; };
  }, [id]);

  const downloadReport = async () => {
    setDownloading(true);
    setError('');
    try {
      const response = await resumeApi.downloadPdf(id);
      const url = URL.createObjectURL(response);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ResumeIQ_Report_v${details?.resume?.version_no || id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setError(err.message || 'Unable to download the report.');
    } finally {
      setDownloading(false);
    }
  };

  const refreshSuggestions = async () => {
    setGeneratingSuggestions(true);
    setSuggestionNotice('');
    setError('');
    try {
      const response = await resumeApi.regenerateAi(id);
      setDetails((current) => ({
        ...current,
        recommendations: response.data?.recommendations || []
      }));
      setSuggestionNotice(response.data?.aiStatus === 'COMPLETED'
        ? 'AI reviewed this resume and refreshed the suggestions.'
        : response.data?.aiMessage || 'AI is unavailable; showing general resume guidance.');
    } catch (err) {
      setError(err.message || 'Unable to refresh resume suggestions.');
    } finally {
      setGeneratingSuggestions(false);
    }
  };

  if (loading) {
    return <SeekerLayout><div className="grid min-h-72 place-items-center text-sm text-slate-500" role="status">Loading resume analysis…</div></SeekerLayout>;
  }

  if (error && !details) {
    return (
      <SeekerLayout>
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
          <TriangleAlert className="mx-auto h-8 w-8 text-red-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">We couldn’t load this analysis</h1>
          <p role="alert" className="mt-2 text-sm text-slate-600">{error}</p>
          <Link to="/dashboard" className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#315a48] bg-[#10221a] px-4 py-2.5 text-sm font-semibold text-[#a7f3d0] hover:bg-[#162b21]">
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Link>
        </div>
      </SeekerLayout>
    );
  }

  const analysis = details?.analysis;
  const breakdown = analysis?.score_breakdown || {};
  const checklist = breakdown.atsChecklist || {};
  const quality = Math.max(0, Math.min(100, Number(analysis?.quality_score) || 0));
  const ats = Math.max(0, Math.min(100, Number(analysis?.ats_score) || 0));
  const strengths = (analysis?.strengths || []).map(displayText).filter(Boolean);
  const weaknesses = analysis?.weaknesses || EMPTY_WEAKNESSES;
  const missingSections = analysis?.missing_sections || [];
  const recommendations = details?.recommendations || [];

  return (
    <SeekerLayout>
      <div className="observatory-page analysis-page space-y-6">
        <header className="flex flex-col gap-4 border-b border-[#29333f] pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <Link to="/dashboard" className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900">
              <ArrowLeft className="h-3.5 w-3.5" /> Dashboard
            </Link>
            <h1 className="truncate text-2xl font-extrabold tracking-tight text-slate-900">Resume analysis</h1>
            <p className="mt-1 truncate text-sm text-slate-500">Version {details?.resume?.version_no} · {details?.resume?.original_filename}</p>
          </div>
          <button type="button" onClick={downloadReport} disabled={downloading} className="observatory-primary-button inline-flex shrink-0 items-center justify-center gap-2 disabled:cursor-wait">
            <Download className="h-4 w-4" /> {downloading ? 'Preparing report…' : 'Download report'}
          </button>
        </header>

        {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
        {details?.aiMessage && !suggestionNotice && <div role="note" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{details.aiMessage}</div>}

        <div className="observatory-view-switch" role="tablist" aria-label="Analysis workspace">
          <button type="button" role="tab" aria-selected={activeView === 'analysis'} onClick={() => setActiveView('analysis')}><FileText /> Analysis telemetry</button>
          <button type="button" role="tab" aria-selected={activeView === 'detox'} onClick={() => setActiveView('detox')}><Sparkles /> AI Detox & ATS Studio</button>
        </div>

        {activeView === 'detox' ? (
          <AtsStudio analysisId={id} atsScore={ats} />
        ) : (
          <>
        <section className="analysis-scoreboard" aria-label="Resume score estimates">
          <article className="analysis-score">
            <div>
              <h2 className="text-sm font-semibold text-slate-500">Resume quality</h2>
              <p className="analysis-score-number">{quality}<small> / 100</small></p>
              <p className="mt-2 text-xs leading-5 text-slate-500">A guide to structure, writing clarity, and measurable impact.</p>
            </div>
          </article>

          <article className="analysis-score">
            <div className="flex items-start justify-between">
              <div><p className="text-sm font-semibold text-slate-500">ATS readiness</p><p className="mt-2 text-3xl font-extrabold text-emerald-700">{ats}%</p></div>
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><BadgeCheck className="h-5 w-5" /></span>
            </div>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600 transition-all duration-700" style={{ width: `${ats}%` }} /></div>
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2">
              {Object.entries(checklistLabels).map(([key, label]) => (
                <span key={key} className={`flex items-center gap-1.5 text-[11px] ${checklist[key] ? 'text-emerald-700' : 'text-slate-500'}`}>
                  <span aria-hidden="true">{checklist[key] ? '✓' : '•'}</span>{label}
                </span>
              ))}
            </div>
          </article>

          <article className="analysis-score writing-signal">
            <div className="flex items-center gap-2 text-amber-400"><Sparkles className="h-5 w-5" /><h2 className="font-bold">Writing pattern signal</h2></div>
            <p className="mt-4 text-2xl font-extrabold text-slate-900">{analysis?.writing_pattern || 'Not available'}</p>
            <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-slate-600">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              This experimental signal is not proof of AI authorship.
            </p>
          </article>
        </section>

        <section className="practice-strip">
          <h2>Clear, readable resume practices</h2>
          <div className="practice-list">
            <p><strong className="text-slate-800">ATS-friendly structure:</strong> use standard headings and a simple, readable layout.</p>
            <p><strong className="text-slate-800">Evidence-led bullets:</strong> state the action and outcome; include only metrics you can verify.</p>
            <p><strong className="text-slate-800">Consistent details:</strong> keep dates, tense, spelling, and formatting consistent.</p>
            <p><strong className="text-slate-800">Respect local norms:</strong> tailor personal details and conventions to the target country.</p>
          </div>
        </section>

        <section className="analysis-findings">
          <article>
            <h2 className="font-bold text-slate-900">What’s working</h2>
            {strengths.length ? (
              <ul className="mt-4 space-y-3">
                {strengths.map((strength, index) => <li key={`${strength}-${index}`} className="flex gap-2 text-sm leading-5 text-slate-700"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{strength}</li>)}
              </ul>
            ) : <p className="mt-3 text-sm text-slate-500">No strengths were identified in this analysis.</p>}
            <h3 className="mt-6 border-t border-slate-100 pt-4 text-sm font-bold text-slate-800">Sections to consider adding</h3>
            {missingSections.length ? (
              <div className="mt-3 flex flex-wrap gap-2">{missingSections.map((section) => <span key={section} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{section}</span>)}</div>
            ) : <p className="mt-2 text-sm text-slate-500">No standard sections are missing.</p>}
          </article>

          <article>
            <h2 className="font-bold text-slate-900">Make your experience stronger</h2>
            {weaknesses.length ? (
              <div className="mt-4 space-y-3">
                {weaknesses.map((item, index) => (
                  <div key={`${item.original}-${index}`} className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                    <p className="text-sm italic text-slate-700">“{item.original}”</p>
                    <p className="mt-2 text-sm font-medium leading-5 text-emerald-800">{item.suggested}</p>
                    <p className="mt-1 text-xs text-slate-500">{item.reason}</p>
                  </div>
                ))}
              </div>
            ) : <p className="mt-3 text-sm text-slate-500">No wording changes were flagged.</p>}
          </article>

          <article className="recommendation-ledger">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-amber-400" /><h2 className="font-bold text-slate-900">Personalized resume improvements</h2></div>
              <button type="button" onClick={refreshSuggestions} disabled={generatingSuggestions} className="observatory-quiet-button inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold disabled:cursor-wait disabled:opacity-60">
                {generatingSuggestions && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                {generatingSuggestions ? 'Reviewing…' : 'Refresh AI review'}
              </button>
            </div>
            <p className="mt-2 text-xs leading-5 text-slate-500">Suggestions use resume evidence. Verify every edit; the tool must not invent experience, qualifications, or results.</p>
            {suggestionNotice && <p role="status" className="mt-3 rounded-md border border-[#29333f] bg-[#151c24] p-2.5 text-xs text-[#a4b0bc]">{suggestionNotice}</p>}
            {recommendations.length ? (
              <ul className="mt-4 space-y-3">
                {recommendations.map((item) => (
                  <li key={item.recommendation_id} className="flex gap-3 border border-[#29333f] p-3">
                    <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border border-[#315a48] text-xs font-bold text-emerald-300">{item.priority}</span>
                    <span><span className="block text-[10px] font-bold uppercase tracking-wide text-emerald-300">{item.kind}</span><span className="mt-1 block text-sm leading-5 text-slate-700">{item.content}</span></span>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm text-slate-500">No suggestions are available for this analysis yet.</p>}
          </article>
        </section>

        <ResumeXRay resumeText={details?.resumeText || ''} weaknesses={weaknesses} />

        {details?.skills?.length > 0 && (
          <section className="skills-ledger">
            <div className="flex items-center gap-2"><FileText className="h-4 w-4 text-emerald-400" /><h2 className="font-bold text-slate-900">Skills found in your resume</h2></div>
            <div className="mt-4 flex flex-wrap gap-2">
              {details.skills.map((skill) => <span key={skill.skill_id} className="rounded-sm border border-[#315a48] bg-[#10221a] px-3 py-1.5 text-xs font-semibold text-emerald-200">{skill.name}</span>)}
            </div>
          </section>
        )}
        {careerMap?.recommendations?.length > 0 && (
          <SkillConstellation
            roles={careerMap.recommendations}
            skills={details?.skills || []}
            growthSkills={(skillGapMap?.rankedMissing || []).map((skill) => skill.name)}
          />
        )}
        {careerMapError && <p role="status" className="ats-disclaimer">{careerMapError} Open Skill Gaps for role guidance.</p>}
          </>
        )}
      </div>
    </SeekerLayout>
  );
}

function ResumeXRay({ resumeText, weaknesses }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [previewApplied, setPreviewApplied] = useState(false);
  const selected = weaknesses[selectedIndex];
  const original = String(selected?.original || '').trim();
  const source = String(resumeText || '');
  const matchIndex = original ? source.toLowerCase().indexOf(original.toLowerCase()) : -1;

  useEffect(() => {
    setSelectedIndex(0);
    setPreviewApplied(false);
  }, [weaknesses]);

  return (
    <section className="xray-panel observatory-surface">
      <header className="observatory-section-head">
        <div><p className="telemetry-kicker">RESUME X-RAY / SPLIT-LENS INSPECTOR</p><h2>Trace each writing signal</h2><p>Select a flagged bullet to locate its exact source text. Proposed wording stays a preview until you edit your own document.</p></div>
        {weaknesses.length > 0 && <span className="xray-count">{weaknesses.length} SIGNAL{weaknesses.length === 1 ? '' : 'S'}</span>}
      </header>
      <div className="xray-split">
        <article className="xray-source">
          <div className="xray-pane-label"><span>PARSED RESUME / SOURCE</span><small>{source.length.toLocaleString()} chars</small></div>
          {source ? (
            <pre>{matchIndex >= 0 ? <>{source.slice(0, matchIndex)}<mark>{source.slice(matchIndex, matchIndex + original.length)}</mark>{source.slice(matchIndex + original.length)}</> : source}</pre>
          ) : <p className="xray-empty">Parsed resume text is not available for this analysis.</p>}
        </article>
        <article className="xray-lens">
          <div className="xray-pane-label"><span>INSPECTOR / BULLET SIGNAL</span><small>{selected ? `${selectedIndex + 1} OF ${weaknesses.length}` : 'NO SIGNALS'}</small></div>
          {selected ? (
            <>
              {weaknesses.length > 1 && <label className="xray-select">Select a flagged bullet<select value={selectedIndex} onChange={(event) => { setSelectedIndex(Number(event.target.value)); setPreviewApplied(false); }}>{weaknesses.map((item, index) => <option key={`${item.original}-${index}`} value={index}>{String(item.original || `Signal ${index + 1}`).slice(0, 90)}</option>)}</select></label>}
              <p className="xray-reason">{selected.reason || 'This bullet was flagged for a possible wording improvement.'}</p>
              <div className="xray-bullet-preview"><span>{previewApplied ? 'PREVIEW WORDING' : 'SOURCE BULLET'}</span><p>{previewApplied ? selected.suggested : selected.original}</p></div>
              <button type="button" className="observatory-primary-button" disabled={!selected.suggested} onClick={() => setPreviewApplied((applied) => !applied)}>{previewApplied ? 'Restore source wording' : 'Preview bullet upgrade'}</button>
              <p className="xray-disclaimer">Preview only: this does not change your uploaded resume or analysis. Verify every fact before using any edit.</p>
              {matchIndex < 0 && <p className="xray-not-found">This source phrase could not be located verbatim in the parsed text; inspect the original file before applying edits.</p>}
            </>
          ) : <p className="xray-empty">No bullets were flagged in this analysis. Upload an updated resume to run a new inspection.</p>}
        </article>
      </div>
    </section>
  );
}
