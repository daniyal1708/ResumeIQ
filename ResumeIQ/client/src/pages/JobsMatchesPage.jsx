import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Check, Clipboard, LoaderCircle, RotateCcw, Sparkles } from 'lucide-react';
import SeekerLayout from '../components/common/SeekerLayout';
import { jobApi } from '../api/jobApi';

export default function JobsMatchesPage() {
  const [jobDescription, setJobDescription] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [result, setResult] = useState(null);
  const [selected, setSelected] = useState({});
  const [edited, setEdited] = useState({});
  const [editingIndex, setEditingIndex] = useState(-1);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const activeAlignment = useMemo(() => {
    if (!result?.requiredKeywords?.length) return null;
    const covered = new Set(result.before?.matchedKeywords || []);
    result.suggestions.forEach((suggestion, index) => {
      if (!selected[index]) return;
      (suggestion.keywords || []).forEach((keyword) => covered.add(keyword));
    });
    return Math.round((covered.size / result.requiredKeywords.length) * 100);
  }, [result, selected]);

  const activeMissing = useMemo(() => {
    if (!result) return [];
    const covered = new Set(result.before?.matchedKeywords || []);
    result.suggestions.forEach((suggestion, index) => {
      if (selected[index]) (suggestion.keywords || []).forEach((keyword) => covered.add(keyword));
    });
    return result.requiredKeywords.filter((keyword) => !covered.has(keyword));
  }, [result, selected]);

  const runTailoring = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (jobDescription.trim().length < 20) {
      setError('Paste a job description with at least 20 characters.');
      return;
    }

    setLoading(true);
    try {
      const response = await jobApi.tailor({ jobDescription, targetRole });
      setResult(response.data);
      setSelected({});
      setEdited({});
      setEditingIndex(-1);
    } catch (requestError) {
      setError(requestError.message || 'The job description could not be analyzed. Check your resume and try again.');
    } finally {
      setLoading(false);
    }
  };

  const saveEdit = (index) => {
    const text = draft.trim();
    if (!text) {
      setError('A rewrite cannot be empty. Keep the source or enter revised wording.');
      return;
    }
    setEdited((current) => ({ ...current, [index]: text }));
    setSelected((current) => ({ ...current, [index]: true }));
    setEditingIndex(-1);
    setDraft('');
    setError('');
    setNotice('Your edit is included in the alignment preview only. Verify it before using it.');
  };

  const copySelected = async () => {
    const lines = result.suggestions
      .map((suggestion, index) => selected[index]
        ? `${suggestion.sourceText}\n${edited[index] || suggestion.rewrite}`
        : '')
      .filter(Boolean)
      .join('\n\n');
    if (!lines) return;
    try {
      await navigator.clipboard.writeText(lines);
      setNotice('Selected wording copied. Review each fact before using it.');
    } catch (_copyError) {
      setError('Clipboard access is unavailable. Select and copy the wording manually.');
    }
  };

  return (
    <SeekerLayout>
      <div className="tailor-page">
        <header className="page-heading tailor-heading">
          <div>
            <h1>JD Tailor &amp; Odds</h1>
            <p>Compare a role description with your resume evidence, then choose which grounded edits to preview.</p>
          </div>
          <span className="estimate-label">ESTIMATE · NOT HIRING ODDS</span>
        </header>

        {error && <div role="alert" className="workspace-alert"><AlertCircle aria-hidden="true" />{error}</div>}
        {notice && <div role="status" className="workspace-notice"><Check aria-hidden="true" />{notice}</div>}

        <div className="tailor-workbench">
          <form className="tailor-input-pane" onSubmit={runTailoring}>
            <header>
              <span className="pane-index">01</span>
              <div><h2>Role brief</h2><p>Paste the job description you want to compare.</p></div>
            </header>
            <label className="field-label" htmlFor="tailor-role">Target role <span>Optional</span></label>
            <input
              id="tailor-role"
              type="text"
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
              placeholder="e.g. Product designer"
              maxLength={120}
            />
            <label className="field-label" htmlFor="tailor-description">Job description</label>
            <textarea
              id="tailor-description"
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              placeholder="Paste responsibilities, qualifications, and skills from the role description…"
              maxLength={20000}
              required
            />
            <div className="field-meta"><span>20–20,000 characters</span><span>{jobDescription.length.toLocaleString()} / 20,000</span></div>
            <button type="submit" className="button-primary tailor-submit" disabled={loading || jobDescription.trim().length < 20}>
              {loading ? <LoaderCircle className="spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
              {loading ? 'Reviewing evidence…' : 'Compare & tailor'}
              {!loading && <ArrowRight aria-hidden="true" />}
            </button>
            <p className="tailor-privacy">Resume contact details are removed before an AI provider is asked for wording suggestions.</p>
          </form>

          <section className="tailor-results-pane" aria-live="polite">
            {!result ? (
              <div className="tailor-empty">
                <span className="empty-glyph"><FileTextIcon /></span>
                <h2>Your comparison will appear here.</h2>
                <p>Upload a resume first. ResumeIQ will identify supported skill terms and suggest up to five evidence-grounded line edits.</p>
              </div>
            ) : (
              <>
                <header className="tailor-results-head">
                  <div><span className="pane-index">02</span><div><h2>{result.targetRole || 'Resume alignment'}</h2><p>Resume version {result.resumeVersion} · {result.requiredKeywords.length} matched role terms</p></div></div>
                  <button type="button" className="button-secondary copy-button" onClick={copySelected} disabled={!Object.values(selected).some(Boolean)}>
                    <Clipboard aria-hidden="true" /> Copy selected
                  </button>
                </header>

                <div className="alignment-comparison">
                  <AlignmentReadout label="Current wording" value={result.before.alignmentScore} />
                  <ArrowRight className="alignment-arrow" aria-hidden="true" />
                  <AlignmentReadout label="With selected edits" value={activeAlignment} isActive />
                </div>
                <p className="alignment-explainer">
                  Estimated keyword coverage of detected role terms. It is not a probability of being selected, an ATS result, or a measure of qualification.
                </p>

                <div className="keyword-ledger">
                  <div className="ledger-head"><h3>Detected role terms</h3><span>{result.requiredKeywords.length} TERMS</span></div>
                  {result.requiredKeywords.length ? (
                    <ul>
                      {result.requiredKeywords.map((keyword) => (
                        <li key={keyword} className={(result.before.matchedKeywords.includes(keyword) || (result.suggestions.some((suggestion, index) => selected[index] && suggestion.keywords.includes(keyword)))) ? 'is-covered' : 'is-missing'}>
                          <span>{keyword}</span>
                          <span>{result.before.matchedKeywords.includes(keyword) ? 'In resume' : result.suggestions.some((suggestion, index) => selected[index] && suggestion.keywords.includes(keyword)) ? 'Selected edit' : 'Not found'}</span>
                        </li>
                      ))}
                    </ul>
                  ) : <p className="ledger-empty">No known skill terms were detected in this description, so a keyword coverage estimate is unavailable.</p>}
                </div>

                <section className="tailor-suggestions">
                  <header className="ledger-head"><h3>Evidence-led wording</h3><span>{result.suggestions.length} SUGGESTIONS</span></header>
                  {result.suggestions.length ? result.suggestions.map((suggestion, index) => (
                    <article className={`tailor-suggestion${selected[index] ? ' is-selected' : ''}`} key={`${suggestion.sourceText}-${index}`}>
                      <div className="suggestion-text">
                        <div><span>YOUR SOURCE</span><p>{suggestion.sourceText}</p></div>
                        <ArrowRight aria-hidden="true" />
                        <div>
                          <span>PROPOSED WORDING</span>
                          {editingIndex === index
                            ? <textarea value={draft} onChange={(event) => setDraft(event.target.value)} aria-label={`Edit proposed wording ${index + 1}`} rows={3} />
                            : <p>{edited[index] || suggestion.rewrite}</p>}
                        </div>
                      </div>
                      <p className="suggestion-reason">{suggestion.reason}</p>
                      {suggestion.keywords.length > 0 && <p className="suggestion-keywords">SUPPORTED TERMS · {suggestion.keywords.join(' · ')}</p>}
                      <div className="suggestion-actions">
                        {editingIndex === index ? (
                          <>
                            <button type="button" className="button-primary button-small" onClick={() => saveEdit(index)}>Save edit</button>
                            <button type="button" className="button-secondary button-small" onClick={() => { setEditingIndex(-1); setDraft(''); }}>Cancel</button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className={`button-small${selected[index] ? ' is-selected' : ' button-secondary'}`}
                              aria-pressed={Boolean(selected[index])}
                              onClick={() => setSelected((current) => ({ ...current, [index]: !current[index] }))}
                            >
                              {selected[index] ? <><Check aria-hidden="true" /> Included in preview</> : 'Use in preview'}
                            </button>
                            <button type="button" className="text-control" onClick={() => { setEditingIndex(index); setDraft(edited[index] || suggestion.rewrite); }}>
                              Edit
                            </button>
                            {selected[index] && <button type="button" className="text-control" onClick={() => { setSelected((current) => ({ ...current, [index]: false })); setEdited((current) => ({ ...current, [index]: undefined })); }}>
                              <RotateCcw aria-hidden="true" /> Restore source
                            </button>}
                          </>
                        )}
                      </div>
                    </article>
                  )) : <p className="suggestions-empty">No line edits were suggested. Review the detected terms and keep your original wording where it is already clear.</p>}
                </section>
                {activeMissing.length > 0 && <p className="missing-note">Not evidenced: {activeMissing.join(' · ')}. Do not add a skill unless your experience supports it.</p>}
              </>
            )}
          </section>
        </div>
      </div>
    </SeekerLayout>
  );
}

function AlignmentReadout({ label, value, isActive = false }) {
  return (
    <div className={`alignment-readout${isActive ? ' is-active' : ''}`}>
      <span>{label}</span>
      <strong>{value == null ? '—' : `${value}%`}</strong>
    </div>
  );
}

function FileTextIcon() {
  return <span aria-hidden="true" className="document-mark">TXT</span>;
}
