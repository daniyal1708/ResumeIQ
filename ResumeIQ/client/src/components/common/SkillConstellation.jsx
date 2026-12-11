import React, { useState } from 'react';

export default function SkillConstellation({ roles = [], skills = [], growthSkills = [], compact = false }) {
  const [activeRoleIndex, setActiveRoleIndex] = useState(0);
  const role = roles[Math.min(activeRoleIndex, Math.max(roles.length - 1, 0))];
  if (!role) return null;

  const resumeSkills = skills
    .map((skill) => typeof skill === 'string' ? skill : skill?.name)
    .filter(Boolean);
  const evidence = [...new Set([...(role.evidenceSkills || []), ...resumeSkills])].slice(0, 10);
  const evidenceSet = new Set(evidence.map((skill) => skill.toLowerCase()));
  const growth = [...new Set([...(role.growthAreas || []), ...growthSkills])]
    .filter((skill) => !evidenceSet.has(skill.toLowerCase()))
    .slice(0, 10);

  return (
    <section className={`trajectory-panel${compact ? ' is-compact' : ''}`} aria-label="Career trajectories">
      <header className="trajectory-panel-heading">
        <h2>Career trajectories</h2>
        <p>Resume-informed directions to explore—not vacancies or hiring predictions.</p>
      </header>
      {roles.length > 1 && (
        <div className="trajectory-role-tabs" role="tablist" aria-label="Choose a role direction">
          {roles.slice(0, 5).map((item, index) => (
            <button
              type="button"
              key={`${item.title}-${index}`}
              role="tab"
              aria-selected={index === activeRoleIndex}
              onClick={() => setActiveRoleIndex(index)}
            >
              {item.title}
            </button>
          ))}
        </div>
      )}
      <div className="trajectory-role-detail">
        <h3>{role.title}</h3>
        {role.fitReason && <p>{role.fitReason}</p>}
      </div>
      <div className="trajectory-evidence-grid">
        <section>
          <h4>Evidence found in your resume</h4>
          {evidence.length ? (
            <ul>{evidence.map((skill) => <li key={skill} className="is-evidence">{skill}</li>)}</ul>
          ) : <p>No specific skills were detected for this direction.</p>}
        </section>
        <section>
          <h4>Areas you could explore</h4>
          {growth.length ? (
            <ul>{growth.map((skill) => <li key={skill} className="is-growth">{skill}</li>)}</ul>
          ) : <p>No additional growth areas were identified.</p>}
        </section>
      </div>
      {role.nextSteps?.length > 0 && (
        <details className="trajectory-next-steps">
          <summary>Possible next steps <span>{role.nextSteps.length}</span></summary>
          <ol>{role.nextSteps.slice(0, 5).map((step, index) => <li key={`${step}-${index}`}>{step}</li>)}</ol>
        </details>
      )}
    </section>
  );
}
