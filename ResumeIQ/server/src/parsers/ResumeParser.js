const { detectSections } = require('./SectionDetector');

const SKILL_ALIASES = {
  javascript: ['javascript', 'js', 'es6', 'ecmascript'],
  typescript: ['typescript', 'ts'],
  python: ['python', 'py'],
  java: ['java'],
  cpp: ['c++', 'cpp'],
  sql: ['sql', 'mysql', 'postgresql', 'postgres', 'sqlite', 't-sql'],
  html5: ['html5', 'html'],
  css3: ['css3', 'css', 'scss', 'sass'],
  react: ['react', 'reactjs', 'react.js'],
  nodejs: ['node.js', 'nodejs', 'node'],
  expressjs: ['express.js', 'expressjs', 'express'],
  'tailwind-css': ['tailwind css', 'tailwindcss', 'tailwind'],
  mysql: ['mysql'],
  mongodb: ['mongodb', 'mongo'],
  git: ['git', 'github', 'gitlab'],
  docker: ['docker', 'containerization', 'containers'],
  aws: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'],
  'rest-apis': ['rest api', 'rest apis', 'restful', 'rest'],
  'unit-testing': ['unit testing', 'unit test', 'testing'],
  jest: ['jest'],
  postman: ['postman'],
  figma: ['figma'],
  linux: ['linux', 'ubuntu', 'bash', 'shell'],
  'machine-learning': ['machine learning', 'ml', 'scikit-learn', 'tensorflow', 'pytorch'],
  'data-analysis': ['data analysis', 'data analytics', 'pandas', 'numpy', 'excel'],
  communication: ['communication', 'communicating', 'presentation'],
  teamwork: ['teamwork', 'collaborated', 'collaboration', 'cross-functional'],
  'problem-solving': ['problem solving', 'problem-solving', 'analytical'],
  'time-management': ['time management', 'time-management', 'deadlines'],
  leadership: ['leadership', 'led', 'mentored', 'spearheaded']
};

class ResumeParser {
  constructor() {
    if (new.target === ResumeParser) {
      throw new Error('ResumeParser is an abstract class and cannot be instantiated directly.');
    }
    this.text = '';
  }

  async parse(_buffer) {
    throw new Error('parse(buffer) must be implemented by subclass.');
  }

  detectSections(text = this.text) {
    return detectSections(text);
  }

  extractSkills(text = this.text, catalogSkills = []) {
    const lowerText = String(text || '').toLowerCase();
    const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const extracted = [];

    for (const skill of catalogSkills) {
      const norm = skill.normalized_name;
      const aliases = SKILL_ALIASES[norm] || [skill.name.toLowerCase()];

      let matched = false;
      let matchCount = 0;
      let evidence = null;

      for (const alias of aliases) {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'gi');
        const hits = lowerText.match(regex);
        if (hits && hits.length > 0) {
          matched = true;
          matchCount += hits.length;
          if (!evidence) {
            const lineHit = lines.find((l) => new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(l));
            if (lineHit) evidence = lineHit.slice(0, 220);
          }
        }
      }

      if (matched) {
        const proficiency = matchCount >= 2 || (evidence && evidence.length > 35) ? 'EXISTING' : 'PARTIAL';
        extracted.push({
          skill_id: skill.skill_id,
          name: skill.name,
          normalized_name: skill.normalized_name,
          family: skill.family,
          proficiency,
          evidence
        });
      }
    }

    return extracted;
  }
}

module.exports = ResumeParser;
