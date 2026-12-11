import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SeekerLayout from '../components/common/SeekerLayout';
import { resumeApi } from '../api/resumeApi';
import { Upload, CheckCircle2, AlertCircle } from 'lucide-react';

export default function UploadResumePage() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [targetRole, setTargetRole] = useState('');
  const [stageIndex, setStageIndex] = useState(0);

  const steps = [
    { title: 'Document parsing', detail: 'Reading the PDF or DOCX text and structure' },
    { title: 'Resume checks', detail: 'Reviewing sections, skills, and writing patterns' },
    { title: 'Career guidance', detail: 'Mapping detected skills to role directions' },
    { title: 'Review-ready report', detail: 'Preparing score reasons and suggestions' }
  ];

  const validateFile = (selected) => {
    if (!selected) return;
    const extension = selected.name.split('.').pop()?.toLowerCase();
    if (!['pdf', 'docx'].includes(extension)) {
      setFile(null);
      setError('Only PDF and DOCX resumes are supported.');
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      setFile(null);
      setError('File exceeds the 5 MB limit. Please select a smaller resume.');
      return;
    }
    setError(null);
    setFile(selected);
  };

  const handleFileSelect = (e) => validateFile(e.target.files?.[0]);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(5);
    setStageIndex(0);
    const stageTimer = window.setInterval(() => {
      setStageIndex((current) => Math.min(current + 1, steps.length - 1));
      setProgress((current) => Math.min(current + 6, 92));
    }, 1700);

    try {
      const formData = new FormData();
      formData.append('resume', file);
      if (targetRole) formData.append('targetRole', targetRole);
      const res = await resumeApi.upload(formData, (event) => {
        if (!event.total) return;
        const percent = Math.min(65, Math.round((event.loaded / event.total) * 65));
        setProgress((current) => Math.max(current, percent));
      });
      window.clearInterval(stageTimer);
      setProgress(100);
      setStageIndex(steps.length);
      setTimeout(() => {
        navigate(`/analyses/${res.data.analysis.analysis_id}`);
      }, 800);
    } catch (err) {
      window.clearInterval(stageTimer);
      setUploading(false);
      setProgress(0);
      setStageIndex(0);
      setError(err.message || 'Upload and analysis failed. Please ensure the file contains readable text.');
    }
  };

  return (
    <SeekerLayout>
      <div className="observatory-page mx-auto max-w-5xl space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Analyze a resume</h1>
          <p className="text-sm text-slate-500 mt-1">Upload a PDF or DOCX to map the evidence, structure and next-step signals in your resume.</p>
          <p className="mt-2 text-xs leading-5 text-slate-500">When an AI provider is configured, email addresses, phone numbers, and LinkedIn URLs are removed from resume excerpts before AI guidance is requested.</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="telemetry-dropzone interactive-card">
          <input
            type="file"
            id="resume-file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={handleFileSelect}
            className="hidden"
          />
          <label
            htmlFor="resume-file"
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              validateFile(event.dataTransfer.files?.[0]);
            }}
            className={`telemetry-dropzone-target ${dragging ? 'is-dragging' : ''}`}
          >
            <Upload className={`telemetry-upload-icon ${dragging ? 'is-lifted' : ''}`} />
            <p className="telemetry-drop-title">
              {file ? file.name : 'Drag & drop your resume here, or click to browse'}
            </p>
            <p className="telemetry-drop-meta">PDF / DOCX · 5 MB max · English-language resumes</p>
          </label>

          {file && !uploading && (
            <div className="telemetry-upload-actions">
              <label className="auth-field telemetry-role-select">Target role
                <select value={targetRole} onChange={(event) => setTargetRole(event.target.value)}>
                  <option value="">Suggest a direction from detected skills</option>
                  <option>Frontend Engineer</option>
                  <option>Backend Developer</option>
                  <option>Data Analyst</option>
                  <option>Cloud / DevOps Engineer</option>
                  <option>Product Analyst</option>
                </select>
              </label>
              <button type="button" onClick={() => { setFile(null); setError(null); }} className="observatory-quiet-button">
                Choose another
              </button>
              <button
                type="button"
                onClick={handleUpload}
                className="observatory-primary-button"
              >
                Analyze resume <span aria-hidden="true">→</span>
              </button>
            </div>
          )}
        </div>

        {uploading && (
          <div className="telemetry-scanner">
            <div className="telemetry-scanner-head">
              <div><h2>{steps[Math.min(stageIndex, steps.length - 1)].title}</h2><p>{steps[Math.min(stageIndex, steps.length - 1)].detail}</p></div>
              <span className="telemetry-readout">{progress}<small>%</small></span>
            </div>
            <p className="telemetry-filename"><FileNameIcon /> {file?.name}</p>
            <div className="telemetry-track"><div style={{ width: `${progress}%` }} /></div>
            <div className="telemetry-stage-list">
              {steps.map((step, index) => (
                <div key={step.title} className={index < stageIndex ? 'is-complete' : index === stageIndex ? 'is-current' : ''}>
                  <span>{index < stageIndex ? <CheckCircle2 /> : index === stageIndex ? <span className="stage-pulse" /> : <span className="stage-empty" />}</span>
                  <span><b>{step.title}</b><small>{step.detail}</small></span>
                </div>
              ))}
            </div>
            <p className="telemetry-disclaimer">Transfer progress is measured from the upload; server-stage indicators are estimates while the analysis request runs.</p>
          </div>
        )}
      </div>
    </SeekerLayout>
  );
}

function FileNameIcon() {
  return <span aria-hidden="true" className="file-signal">PDF</span>;
}
