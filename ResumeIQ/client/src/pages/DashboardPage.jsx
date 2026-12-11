import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, FileText, Upload } from 'lucide-react';
import SeekerLayout from '../components/common/SeekerLayout';
import { resumeApi } from '../api/resumeApi';
import { jobApi } from '../api/jobApi';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const navigate = useNavigate();
  const [latestData, setLatestData] = useState(null);
  const [recommendedRole, setRecommendedRole] = useState(null);
  const [recentResumes, setRecentResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      resumeApi.getLatestAnalysis(),
      jobApi.getRecommendations(),
      resumeApi.list()
    ]).then((results) => {
      if (!active) return;
      const [latest, roles, resumes] = results;
      if (latest.status === 'fulfilled') setLatestData(latest.value.data);
      if (roles.status === 'fulfilled') setRecommendedRole(roles.value.data?.recommendations?.[0] || null);
      if (resumes.status === 'fulfilled') setRecentResumes(resumes.value.data?.resumes || []);
      const failed = results.find((result) => result.status === 'rejected');
      if (failed?.status === 'rejected') setLoadError(failed.reason?.message || 'Some workspace information could not be loaded.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  if (loading) {
    return <SeekerLayout><div className="workspace-loading" role="status">Reading your latest resume signals…</div></SeekerLayout>;
  }

  const analysis = latestData?.analysis;
  const quality = analysis ? Math.round(Number(analysis.quality_score)) : null;
  const ats = analysis ? Math.round(Number(analysis.ats_score)) : null;
  const firstName = user?.full_name?.trim().split(/\s+/)[0] || 'there';

  return (
    <SeekerLayout>
      <div className="overview-page">
        <header className="page-heading overview-heading">
          <div>
            <h1>Welcome back, {firstName}.</h1>
            <p>Your resume workspace, organized around evidence and your next edit.</p>
          </div>
          <Link to="/upload" className="button-primary"><Upload aria-hidden="true" /> Analyze a resume</Link>
        </header>

        {loadError && <div role="alert" className="workspace-alert">{loadError} Refresh the page to try again.</div>}

        <section className="overview-scoreline" aria-label="Latest resume estimates">
          <ScoreLine label="Resume quality" value={quality == null ? '—' : `${quality}`} suffix={quality == null ? '' : '/100'} detail="Structure, clarity, and evidence" />
          <ScoreLine label="ATS readiness" value={ats == null ? '—' : `${ats}%`} detail="Estimated checklist alignment" />
          <ScoreLine label="Career direction" value={recommendedRole?.title || '—'} detail="An idea inferred from detected skills" />
        </section>

        <div className="overview-columns">
          <section className="resume-ledger">
            <header className="section-heading">
              <div><h2>Resume archive</h2><p>Open a version to inspect scores, reasons, and suggested edits.</p></div>
              <Link to="/analyses" className="text-control">All versions <ArrowRight aria-hidden="true" /></Link>
            </header>
            {recentResumes.length ? (
              <div className="resume-ledger-list">
                {recentResumes.map((resume) => (
                  <button
                    type="button"
                    key={resume.resume_id}
                    onClick={() => resume.analysis_id && navigate(`/analyses/${resume.analysis_id}`)}
                    disabled={!resume.analysis_id}
                    className="resume-ledger-row"
                  >
                    <span className="resume-ledger-icon"><FileText aria-hidden="true" /></span>
                    <span className="resume-ledger-copy">
                      <strong>{resume.original_filename || `Resume version ${resume.version_no}`}</strong>
                      <small>Version {resume.version_no} · {formatDate(resume.uploaded_at)}</small>
                    </span>
                    <span className="resume-ledger-score">{resume.quality_score == null ? '—' : Math.round(Number(resume.quality_score))}<small>QUALITY</small></span>
                    <ArrowRight className="ledger-arrow" aria-hidden="true" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="resume-ledger-empty">
                <h3>No resume has been reviewed yet.</h3>
                <p>Upload a PDF or DOCX to begin an evidence-led review.</p>
                <Link to="/upload" className="text-control">Choose a resume <ArrowRight aria-hidden="true" /></Link>
              </div>
            )}
          </section>

          <aside className="overview-side">
            <section className="direction-note">
              <header><span>CAREER DIRECTION</span><Link to="/skill-gaps" aria-label="Explore skill gaps"><ArrowRight aria-hidden="true" /></Link></header>
              {recommendedRole ? (
                <>
                  <h2>{recommendedRole.title}</h2>
                  <p>{recommendedRole.fitReason}</p>
                  <small>Suggested from resume evidence; not a vacancy or hiring recommendation.</small>
                </>
              ) : (
                <>
                  <h2>Build a clearer starting point.</h2>
                  <p>ResumeIQ can suggest role directions after it finds relevant skills in a resume.</p>
                  <Link to="/upload" className="text-control">Upload a resume <ArrowRight aria-hidden="true" /></Link>
                </>
              )}
            </section>

            <section className="overview-notifications">
              <header className="section-heading">
                <div><h2><Bell aria-hidden="true" /> Updates</h2><p>{unreadCount ? `${unreadCount} unread` : 'You’re all caught up'}</p></div>
                {unreadCount > 0 && <button type="button" className="text-control" onClick={markAllRead}>Mark read</button>}
              </header>
              {notifications.length ? notifications.slice(0, 5).map((notification) => (
                <button
                  type="button"
                  key={notification.notification_id}
                  className={`overview-notification${notification.is_read ? '' : ' is-unread'}`}
                  onClick={() => {
                    if (!notification.is_read) markRead(notification.notification_id);
                  }}
                >
                  <span>{notification.message}</span><small>{notification.job_title || 'ResumeIQ update'}</small>
                </button>
              )) : <p className="notification-empty">Important updates will appear here.</p>}
            </section>
          </aside>
        </div>
        <p className="workspace-disclaimer">Resume scores and career suggestions are estimates. They are not official ATS results, verified vacancies, or hiring decisions.</p>
      </div>
    </SeekerLayout>
  );
}

function ScoreLine({ label, value, suffix, detail }) {
  return (
    <article className="overview-score">
      <span>{label}</span>
      <strong>{value}{suffix && <small>{suffix}</small>}</strong>
      <p>{detail}</p>
    </article>
  );
}
