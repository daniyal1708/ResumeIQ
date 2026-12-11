import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Copy, Download, RotateCcw, Upload } from 'lucide-react';
import SeekerLayout from '../components/common/SeekerLayout';
import { resumeApi } from '../api/resumeApi';

function convertDocument(text, format) {
  const clean = text.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
  if (!clean) return '';
  if (format === 'cv') {
    return `CURRICULUM VITAE\n\n${clean}`;
  }
  return `RESUME\n\n${clean}`;
}

export default function ResumeCvConverterPage() {
  const [format, setFormat] = useState('resume');
  const [exportingFormat, setExportingFormat] = useState('');
  const [source, setSource] = useState('');
  const [notice, setNotice] = useState('');
  const [loadingFile, setLoadingFile] = useState(false);
  const [error, setError] = useState('');
  const output = useMemo(() => convertDocument(source, format), [source, format]);

  const importDocument = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setLoadingFile(true);
    try {
      const formData = new FormData();
      formData.append('document', file);
      const response = await resumeApi.convertDocument(formData);
      setSource(response.data?.text || '');
      setNotice(`${response.data?.originalFilename || 'Document'} text imported.`);
    } catch (err) {
      setError(err.message || 'The document could not be imported.');
    } finally {
      setLoadingFile(false);
      event.target.value = '';
    }
  };

  const copyOutput = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setNotice('Document text copied.');
      setError('');
    } catch (_copyError) {
      setError('Clipboard access is unavailable. Select and copy the document text manually.');
    }
  };

  const downloadOutput = async (outputFormat) => {
    if (!output) return;
    setError('');
    setNotice('');
    setExportingFormat(outputFormat);
    try {
      const blob = await resumeApi.exportConvertedDocument({
        text: output,
        format,
        outputFormat
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ResumeIQ_${format === 'cv' ? 'CV' : 'Resume'}.${outputFormat}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNotice(`${format === 'cv' ? 'CV' : 'Resume'} ${outputFormat.toUpperCase()} downloaded.`);
    } catch (err) {
      setError(err.message || `The ${outputFormat.toUpperCase()} export could not be generated.`);
    } finally {
      setExportingFormat('');
    }
  };

  return (
    <SeekerLayout>
      <div className="observatory-page space-y-5">
        <header className="page-heading converter-heading">
          <div>
            <h1>CV ↔ Resume Studio</h1>
            <p>Re-label and export your existing content. The converter does not infer a country format or add experience.</p>
          </div>
          <span className="estimate-label">SOURCE TEXT PRESERVED</span>
        </header>

        {notice && <div role="status" className="ats-studio-message"><Copy className="h-4 w-4" />{notice}</div>}
        {error && <div role="alert" className="ats-studio-message is-error">{error}</div>}

        <section className="converter-workbench">
          <div className="converter-editor">
            <label htmlFor="converter-source" className="field-label">Source document text</label>
            <label className="button-secondary import-document">
              <Upload className="h-4 w-4" />
              {loadingFile ? 'Importing document…' : 'Import PDF or DOCX'}
              <input type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={importDocument} className="hidden" disabled={loadingFile} />
            </label>
            <textarea
              id="converter-source"
              value={source}
              onChange={(event) => { setSource(event.target.value); setNotice(''); }}
              placeholder="Paste the resume or CV text you want to format..."
              maxLength={30000}
            />
            <div className="field-meta"><span>30,000 characters maximum</span><span>{source.length.toLocaleString()} / 30,000</span></div>
            <div className="converter-format" role="group" aria-label="Output format">
              <button type="button" className={format === 'resume' ? 'is-active' : ''} onClick={() => setFormat('resume')}>
                <ArrowLeftRight className="mr-2 inline h-4 w-4" /> Resume
              </button>
              <button type="button" className={format === 'cv' ? 'is-active' : ''} onClick={() => setFormat('cv')}>
                <ArrowLeftRight className="mr-2 inline h-4 w-4" /> CV
              </button>
            </div>
          </div>
          <div className="converter-preview">
            <p className="converter-preview-label">FORMATTED PAPER / LIVE PREVIEW</p>
            <pre className="converter-output">{output || 'Your formatted document will appear here.'}</pre>
            <div className="converter-actions">
              <button type="button" className="button-primary" onClick={() => downloadOutput('docx')} disabled={!output || Boolean(exportingFormat)}>
                <Download className="h-4 w-4" /> {exportingFormat === 'docx' ? 'Preparing DOCX…' : 'Download .docx'}
              </button>
              <button type="button" className="button-secondary" onClick={() => downloadOutput('pdf')} disabled={!output || Boolean(exportingFormat)}>
                <Download className="h-4 w-4" /> {exportingFormat === 'pdf' ? 'Preparing PDF…' : 'Download .pdf'}
              </button>
              <button type="button" className="button-secondary" onClick={copyOutput} disabled={!output}>
                <Copy className="h-4 w-4" /> Copy text
              </button>
              <button type="button" className="text-control" onClick={() => { setSource(''); setNotice(''); setError(''); }}>
                <RotateCcw className="mr-2 inline h-4 w-4" /> Clear
              </button>
            </div>
            <p className="ats-disclaimer mt-3">Verify names, dates, qualifications, and references before use. This converter does not infer or add experience.</p>
          </div>
        </section>
      </div>
    </SeekerLayout>
  );
}
