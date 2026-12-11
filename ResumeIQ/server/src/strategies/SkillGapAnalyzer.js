const AnalysisStrategy = require('./AnalysisStrategy');

const LEARNING_CATALOG = {
  docker: {
    topics: ['Containers vs VMs & Dockerfile syntax', 'Multi-container setups with Docker Compose', 'Image layer caching & container networking'],
    miniProject: 'Containerize a Node.js + MySQL REST API with docker-compose.yml and healthchecks.'
  },
  typescript: {
    topics: ['Static typing, interfaces & union types', 'Generics & utility types (Partial, Pick)', 'Typing Express requests & React component props'],
    miniProject: 'Migrate an existing Express + React CRUD module to strict TypeScript.'
  },
  aws: {
    topics: ['IAM roles & least-privilege security', 'EC2 / Elastic Beanstalk deployment & S3 storage', 'RDS MySQL setup & environment configuration'],
    miniProject: 'Deploy a full-stack web app with S3 file storage and CloudWatch logging.'
  },
  react: {
    topics: ['Hooks (useState, useEffect, useContext)', 'Component composition & React Router v6', 'State management & API error handling'],
    miniProject: 'Build an interactive Job Tracker dashboard with live filtering and state persistence.'
  },
  nodejs: {
    topics: ['Event loop, async/await & streams', 'Express middleware & modular routing', 'JWT authentication & parameterized SQL'],
    miniProject: 'Create a RESTful task API with JWT auth, rate limiting, and unit tests.'
  },
  sql: {
    topics: ['INNER/LEFT JOINs & aggregations', 'Indexing, foreign keys & normalization (3NF)', 'Parameterized queries & transaction isolation'],
    miniProject: 'Design and query a 5-table e-commerce analytics schema in MySQL 8.'
  },
  python: {
    topics: ['Data structures, comprehensions & OOP', 'Virtual environments & FastAPI/Flask basics', 'Data manipulation with Pandas'],
    miniProject: 'Build a CLI resume keyword frequency analyzer using Python.'
  },
  'tailwind-css': {
    topics: ['Utility-first layout with Flex & Grid', 'Responsive breakpoints & state variants', 'Accessible form & card design tokens'],
    miniProject: 'Clone a modern SaaS analytics dashboard purely with Tailwind CSS.'
  },
  jest: {
    topics: ['Unit testing assertions & test suites', 'Mocking modules & async API calls', 'Test coverage reporting'],
    miniProject: 'Write a 90%-coverage Jest test suite for an authentication and matching service.'
  }
};

class SkillGapAnalyzer extends AnalysisStrategy {
  analyze(resumeSkills = [], openJobs = []) {
    const resumeMap = new Map(resumeSkills.map((s) => [s.normalized_name, s]));
    const missingFreq = new Map();
    const skillClassification = [];

    // Collect every unique skill required across open jobs
    const requiredUnique = new Map();
    for (const job of openJobs) {
      for (const js of job.skills || []) {
        if (!requiredUnique.has(js.normalized_name)) {
          requiredUnique.set(js.normalized_name, js);
        }
        const hit = resumeMap.get(js.normalized_name);
        if (!hit) {
          const entry = missingFreq.get(js.normalized_name) || {
            skill_id: js.skill_id,
            name: js.name,
            normalized_name: js.normalized_name,
            family: js.family,
            openJobCount: 0,
            jobs: []
          };
          entry.openJobCount += 1;
          entry.jobs.push(job.title);
          missingFreq.set(js.normalized_name, entry);
        }
      }
    }

    for (const [norm, skill] of requiredUnique.entries()) {
      const hit = resumeMap.get(norm);
      skillClassification.push({
        skill_id: skill.skill_id,
        name: skill.name,
        normalized_name: norm,
        family: skill.family,
        status: hit ? (hit.proficiency === 'EXISTING' ? 'EXISTING' : 'PARTIAL') : 'MISSING'
      });
    }

    const rankedMissing = [...missingFreq.values()].sort((a, b) => b.openJobCount - a.openJobCount);

    // Top 3 roadmap entries (FR-26)
    const roadmap = rankedMissing.slice(0, 3).map((item, idx) => {
      const guide = LEARNING_CATALOG[item.normalized_name] || {
        topics: [
          `Core concepts & syntax of ${item.name}`,
          `Best practices and common patterns in ${item.name}`,
          `Integrating ${item.name} into production workflows`
        ],
        miniProject: `Build a focused portfolio mini-project demonstrating ${item.name} with README & tests.`
      };
      return {
        rank: idx + 1,
        skill_id: item.skill_id,
        name: item.name,
        normalized_name: item.normalized_name,
        openJobCount: item.openJobCount,
        jobs: item.jobs.slice(0, 3),
        learningTopics: guide.topics,
        miniProject: guide.miniProject
      };
    });

    return {
      classification: skillClassification,
      rankedMissing,
      roadmap
    };
  }
}

module.exports = SkillGapAnalyzer;
