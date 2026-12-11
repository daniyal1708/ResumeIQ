import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, Check, FileText, ShieldCheck } from 'lucide-react';

const stages = [
  {
    id: 'inspect',
    label: 'Inspect',
    heading: 'See what the document says.',
    line: 'Built a clear account setup flow for new users.',
    note: 'Structure, writing signals, and score reasons stay visible.'
  },
  {
    id: 'revise',
    label: 'Revise',
    heading: 'Choose what changes.',
    line: 'Designed an account setup flow with clear steps for new users.',
    note: 'A proposed rewrite stays beside its source until you accept it.'
  },
  {
    id: 'export',
    label: 'Export',
    heading: 'Leave with a usable file.',
    line: 'A clean single-column document, ready for your final review.',
    note: 'Export a PDF or DOCX without altering the original upload.'
  }
];

export default function LandingPage() {
  const [activeStage, setActiveStage] = useState(stages[0].id);
  const stage = stages.find((item) => item.id === activeStage) || stages[0];

  return (
    <div className="landing-page">
      <header className="landing-header">
        <Link to="/" className="landing-wordmark">ResumeIQ<span>CAREER WORKSPACE</span></Link>
        <nav aria-label="Main navigation">
          <a href="#method">Method</a>
          <a href="#principles">Principles</a>
        </nav>
        <div className="landing-session">
          <Link to="/login" className="landing-signin">Sign in</Link>
          <Link to="/register" className="button-primary">Create account <ArrowRight aria-hidden="true" /></Link>
        </div>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-copy">
            <h1>Make the document prove its case.</h1>
            <p className="landing-lede">
              Audit a resume, inspect its wording, and shape a clearer document—one decision at a time.
            </p>
            <div className="landing-actions">
              <Link to="/register" className="button-primary">Start with your resume <ArrowRight aria-hidden="true" /></Link>
              <a href="#method" className="button-secondary">See how it works <ArrowDownRight aria-hidden="true" /></a>
            </div>
            <p className="landing-trust"><ShieldCheck aria-hidden="true" /> PDF or DOCX · 5 MB maximum · Scores are estimates, not official ATS results</p>
          </div>

          <section className="landing-demo" aria-label="Illustrative resume review">
            <div className="landing-demo-head">
              <div><span className="status-dot" /> Illustrative sample</div>
              <span>REVIEW / 01</span>
            </div>
            <div className="landing-stage-tabs" role="tablist" aria-label="Resume review stages">
              {stages.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  role="tab"
                  aria-selected={activeStage === item.id}
                  onClick={() => setActiveStage(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className={`landing-demo-body is-${stage.id}`}>
              <p>{stage.heading}</p>
              <article className="landing-paper">
                <header><span>EXPERIENCE</span><span>PAGE 01</span></header>
                <h2>Product designer</h2>
                <p className="landing-paper-meta">Example project · 2022–2024</p>
                <p className="landing-paper-line">{stage.line}</p>
                <footer><span><Check aria-hidden="true" /> Source stays in view</span><FileText aria-hidden="true" /></footer>
              </article>
              <p className="landing-demo-note">{stage.note}</p>
            </div>
          </section>
        </section>

        <section id="method" className="landing-method">
          <header><h2>A deliberate path from upload to export.</h2><p>Each recommendation is visible. Every final edit remains yours.</p></header>
          <div className="method-steps">
            <article><span>01</span><div><h3>Read the evidence</h3><p>Review structure, clarity, and estimated ATS readiness with the reasons beside each score.</p></div></article>
            <article><span>02</span><div><h3>Revise with control</h3><p>Compare a flagged line with its proposal. Accept, revert, or edit before it reaches the preview.</p></div></article>
            <article><span>03</span><div><h3>Compare and carry forward</h3><p>Align wording with a job description, convert Resume ↔ CV, and export a clean copy after checking every claim.</p></div></article>
          </div>
        </section>

        <section id="principles" className="landing-principles">
          <h2>Guidance, not guarantees.</h2>
          <p>Resume quality, ATS readiness, writing-style signals, and job-description alignment are estimates. They do not predict hiring decisions or prove AI authorship. ResumeIQ does not invent experience, qualifications, or results.</p>
          <Link to="/register" className="button-secondary">Open your workspace <ArrowRight aria-hidden="true" /></Link>
        </section>
      </main>

      <footer className="landing-footer">
        <Link to="/" className="landing-wordmark">ResumeIQ<span>CAREER WORKSPACE</span></Link>
        <p>Keep the evidence. Keep the final say.</p>
      </footer>
    </div>
  );
}
