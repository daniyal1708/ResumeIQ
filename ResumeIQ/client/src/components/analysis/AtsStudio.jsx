import React, { useState } from 'react';
import { AlertCircle, Check, Download, FileText, LoaderCircle, Pencil, RotateCcw, Sparkles } from 'lucide-react';
import { resumeApi } from '../../api/resumeApi';

function bulletText(item) {
  return typeof item === 'string' ? item : item?.text || '';
}

function replaceSegmentText(resume, segmentId, text) {
  if (!resume || !segmentId) return resume;
  const updateBullets = (entries, property) => (entries || []).map((entry) => ({
    ...entry,
    [property]: (entry[property] || []).map((bullet) => bullet?.sourceSegmentId === segmentId
      ? { ...bullet, text }
      : bullet)
  }));
  return {
    ...resume,
    experience: updateBullets(resume.experience, 'bullets'),
    projects: updateBullets(resume.projects, 'bullets'),
    education: updateBullets(resume.education, 'details')
  };
}

function Gauge({ label, value, tone, caption }) {
  const score = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <article className={`ats-gauge-card is-${tone}`}>
      <div className="ats-gauge" role="img" aria-label={`${label}: ${score}%`}>
        <span><strong>{score}</strong><small>%</small></span>
      </div>
      <div><p>{label}</p><small>{caption}</small></div>
    </article>
  );
}

function AtsPreview({ resume, resolutions }) {
  if (!resume) return null;
  const contact = resume.contact || {};
  const contactLine = [contact.email, contact.phone, contact.location].filter(Boolean).join(' | ');
  const links = (contact.links || []).join(' | ');
  return (
    <article className="ats-paper" aria-label="Live ATS resume preview">
      <h2>CONTACT</h2>
      {[contact.name, contactLine, links].filter(Boolean).map((line, index) => <p key={`${line}-${index}`}>{line}</p>)}
      {resume.summary && <><h2>PROFESSIONAL SUMMARY</h2><p>{resume.summary}</p></>}
      {resume.skills?.length > 0 && (
        <>
          <h2>TECHNICAL SKILLS</h2>
          {resume.skills.map((group, index) => <p key={`${group.group}-${index}`}><strong>{group.group}:</strong> {(group.items || []).join(', ')}</p>)}
        </>
      )}
      {resume.experience?.length > 0 && (
        <>
          <h2>EXPERIENCE</h2>
          {resume.experience.map((item, index) => (
            <section key={`${item.company}-${index}`}>
              <h3>{[item.title, item.company, item.dates, item.location].filter(Boolean).join(' | ')}</h3>
              <ul>{(item.bullets || []).map((bullet, bulletIndex) => {
                const state = bullet?.sourceSegmentId ? resolutions[bullet.sourceSegmentId] : '';
                return <li className="ats-paper-line" data-state={state || undefined} key={`${bulletText(bullet)}-${bulletIndex}`}>{bulletText(bullet)}</li>;
              })}</ul>
            </section>
          ))}
        </>
      )}
      {resume.projects?.length > 0 && (
        <>
          <h2>PROJECTS</h2>
          {resume.projects.map((item, index) => (
            <section key={`${item.name}-${index}`}>
              <h3>{[item.name, item.title, item.dates].filter(Boolean).join(' | ')}</h3>
              <ul>{(item.bullets || []).map((bullet, bulletIndex) => {
                const state = bullet?.sourceSegmentId ? resolutions[bullet.sourceSegmentId] : '';
                return <li className="ats-paper-line" data-state={state || undefined} key={`${bulletText(bullet)}-${bulletIndex}`}>{bulletText(bullet)}</li>;
              })}</ul>
            </section>
          ))}
        </>
      )}
      {resume.education?.length > 0 && (
        <>
          <h2>EDUCATION</h2>
          {resume.education.map((item, index) => (
            <section key={`${item.institution}-${index}`}>
              <h3>{[item.degree, item.field, item.institution, item.dates].filter(Boolean).join(' | ')}</h3>
              {(item.details || []).length > 0 && <ul>{item.details.map((detail, detailIndex) => {
                const state = detail?.sourceSegmentId ? resolutions[detail.sourceSegmentId] : '';
                return <li className="ats-paper-line" data-state={state || undefined} key={`${bulletText(detail)}-${detailIndex}`}>{bulletText(detail)}</li>;
              })}</ul>}
            </section>
          ))}
        </>
      )}
    </article>
  );
}

export default function AtsStudio({ analysisId, atsScore }) {
  const [result, setResult] = useState(null);
  const [resume, setResume] = useState(null);
  const [resolutions, setResolutions] = useState({});
  const [editingId, setEditingId] = useState('');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const segments = result?.aiDetection?.flaggedSegments || [];
  const generate = async () => {
    if (result && !window.confirm('Rebuilding will replace the current edits in this studio. Continue?')) return;
    setLoading(true);
    setError('');
    setNotice('');
    try {
      const response = await resumeApi.rebuildAts(analysisId);
      const data = response.data;
      setResult(data);
      setResume(data.atsResume);
      setResolutions(Object.fromEntries((data.aiDetection?.flaggedSegments || []).map((segment) => [segment.id, 'accepted'])));
    } catch (err) {
      setError(err.message || 'The ATS rebuild could not be generated.');
    } finally {
      setLoading(false);
    }
  };

  const applySegment = (segment, replacement, resolution) => {
    setResume((current) => replaceSegmentText(current, segment.id, replacement));
    setResolutions((current) => ({ ...current, [segment.id]: resolution }));
    setNotice(resolution === 'reverted' ? 'Original wording restored in the preview.' : 'The revised wording is applied to the preview.');
  };

  const saveEdit = (segment) => {
    const updatedSegment = { ...segment, humanizedRewrite: draft.trim() };
    if (!updatedSegment.humanizedRewrite) {
      setError('Enter revised wording before saving this edit.');
      return;
    }
    setResult((current) => ({
      ...current,
      aiDetection: {
        ...current.aiDetection,
        flaggedSegments: current.aiDetection.flaggedSegments.map((item) => item.id === segment.id ? updatedSegment : item)
      }
    }));
    applySegment(updatedSegment, updatedSegment.humanizedRewrite, 'edited');
    setEditingId('');
    setDraft('');
    setError('');
  };

  const download = async (format) => {
    setExporting(format);
    setError('');
    setNotice('');
    try {
      const blob = await resumeApi.exportAts(analysisId, format, resume);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ResumeIQ_ATS_Resume.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(`${format.toUpperCase()} resume downloaded.`);
    } catch (err) {
      setError(err.message || `The ${format.toUpperCase()} export could not be generated.`);
    } finally {
      setExporting('');
    }
  };

  return (
    <section className="ats-studio">
      <header className="ats-studio-header">
        <div>
          <h2>Authenticity & resume studio</h2>
          <p>Review every suggested change, then export a single-column resume. The original upload is never changed.</p>
        </div>
        <button type="button" className="observatory-primary-button" onClick={generate} disabled={loading}>
          {loading ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
          {loading ? 'Rebuilding…' : result ? 'Rebuild with AI' : 'Run AI detox'}
        </button>
      </header>

      {error && <div role="alert" className="ats-studio-message is-error"><AlertCircle />{error}</div>}
      {notice && <div role="status" className="ats-studio-message"><Check />{notice}</div>}

      {result ? (
        <>
          <section className="ats-telemetry" aria-label="Resume authenticity telemetry">
            <Gauge label="AI-style likelihood" value={result.aiDetection.aiLikelihoodScore} tone="copper" caption="Experimental style signal; not proof of AI authorship." />
            <Gauge label="Human authenticity signal" value={result.aiDetection.humanAuthenticityScore} tone="teal" caption="A subjective writing-pattern estimate, not proof of authorship." />
            <Gauge label="ATS readiness" value={atsScore} tone="ready" caption="Checklist estimate; not an actual ATS response." />
          </section>

          <div className="ats-workbench">
            <section className="ats-inspector">
              <header className="ats-section-title">
                <div><h3>Flagged phrasing</h3></div>
                <span>{segments.length} SIGNAL{segments.length === 1 ? '' : 'S'}</span>
              </header>
              {segments.length ? segments.map((segment) => (
                <article className="ats-diff-card" key={segment.id}>
                  <div className="ats-diff-columns">
                    <div className="ats-diff-original"><small>{segment.section} / SOURCE</small><p>{segment.originalText}</p></div>
                    <div className="ats-diff-rewrite"><small>HUMANIZED / PROPOSED</small>
                      {editingId === segment.id
                        ? <textarea value={draft} onChange={(event) => setDraft(event.target.value)} aria-label={`Edit rewrite for ${segment.section}`} rows="4" />
                        : <p>{segment.humanizedRewrite}</p>}
                    </div>
                  </div>
                  <p className="ats-diff-reason">{segment.reason}</p>
                  <div className="ats-diff-actions">
                    {editingId === segment.id ? (
                      <>
                        <button type="button" onClick={() => saveEdit(segment)}><Check />Save edit</button>
                        <button type="button" className="is-quiet" onClick={() => { setEditingId(''); setDraft(''); }}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button type="button" aria-pressed={resolutions[segment.id] !== 'reverted'} className={resolutions[segment.id] !== 'reverted' ? 'is-selected' : ''} onClick={() => applySegment(segment, segment.humanizedRewrite, 'accepted')}><Check />Accept</button>
                        <button type="button" aria-pressed={resolutions[segment.id] === 'reverted'} className={resolutions[segment.id] === 'reverted' ? 'is-selected is-copper' : ''} onClick={() => applySegment(segment, segment.originalText, 'reverted')}><RotateCcw />Revert</button>
                        <button type="button" className="is-quiet" onClick={() => { setEditingId(segment.id); setDraft(segment.humanizedRewrite); }}><Pencil />Inline edit</button>
                      </>
                    )}
                  </div>
                </article>
              )) : <p className="ats-empty">No AI-style wording was flagged. The structured resume preview is ready for review.</p>}
            </section>

            <section className="ats-preview-column">
              <header className="ats-section-title">
                <div><h3>ATS document</h3></div>
                <span><FileText /> {resume?.experience?.length || 0} roles</span>
              </header>
              <AtsPreview resume={resume} resolutions={resolutions} />
              <div className="ats-export-bar">
                <p>Standard headings · plain text · no tables or graphics</p>
                <div>
                  <button type="button" onClick={() => download('docx')} disabled={Boolean(exporting)}><Download />{exporting === 'docx' ? 'Preparing…' : 'Download .docx'}</button>
                  <button type="button" onClick={() => download('pdf')} disabled={Boolean(exporting)}><Download />{exporting === 'pdf' ? 'Preparing…' : 'Download .pdf'}</button>
                </div>
              </div>
            </section>
          </div>
          <p className="ats-disclaimer">AI-pattern signals are experimental and cannot determine authorship. Confirm every fact, edit and keyword before using this resume. Exporting does not modify your uploaded file.</p>
        </>
      ) : (
        <div className="ats-studio-empty">
          <Sparkles />
          <h3>Rebuild this resume with evidence</h3>
          <p>AI will flag generic phrasing, structure your existing experience for ATS parsing, and keep every edit under your control.</p>
          <p className="ats-disclaimer">The server routes supported provider keys by prefix and keeps all API keys server-side.</p>
        </div>
      )}
    </section>
  );
}
