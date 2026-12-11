const CANONICAL_SKILLS = [
  ['JavaScript', 'javascript', 'TECHNICAL'],
  ['TypeScript', 'typescript', 'TECHNICAL'],
  ['Python', 'python', 'TECHNICAL'],
  ['Java', 'java', 'TECHNICAL'],
  ['C++', 'cpp', 'TECHNICAL'],
  ['SQL', 'sql', 'TECHNICAL'],
  ['HTML5', 'html5', 'TECHNICAL'],
  ['CSS3', 'css3', 'TECHNICAL'],
  ['React', 'react', 'TOOL'],
  ['Node.js', 'nodejs', 'TOOL'],
  ['Express.js', 'expressjs', 'TOOL'],
  ['Tailwind CSS', 'tailwind-css', 'TOOL'],
  ['MySQL', 'mysql', 'TOOL'],
  ['MongoDB', 'mongodb', 'TOOL'],
  ['Git', 'git', 'TOOL'],
  ['Docker', 'docker', 'TOOL'],
  ['AWS', 'aws', 'TOOL'],
  ['REST APIs', 'rest-apis', 'TECHNICAL'],
  ['Unit Testing', 'unit-testing', 'TECHNICAL'],
  ['Jest', 'jest', 'TOOL'],
  ['Postman', 'postman', 'TOOL'],
  ['Figma', 'figma', 'TOOL'],
  ['Linux', 'linux', 'TOOL'],
  ['Machine Learning', 'machine-learning', 'DOMAIN'],
  ['Data Analysis', 'data-analysis', 'DOMAIN'],
  ['Communication', 'communication', 'SOFT'],
  ['Teamwork', 'teamwork', 'SOFT'],
  ['Problem Solving', 'problem-solving', 'SOFT'],
  ['Time Management', 'time-management', 'SOFT'],
  ['Leadership', 'leadership', 'SOFT']
];

const DEMO_JOBS = [
  {
    title: 'Junior Full-Stack Developer',
    company: 'TechNova',
    category: 'Full-Stack',
    description:
      'Build and maintain responsive React interfaces and Node.js/Express REST APIs backed by MySQL. Collaborate with senior engineers on API design, Git workflows, and containerized deployments.',
    min_experience: 1.0,
    status: 'OPEN',
    mandatorySkills: ['react', 'nodejs', 'sql', 'javascript'],
    optionalSkills: ['docker', 'git', 'typescript']
  },
  {
    title: 'Backend Developer (Node.js)',
    company: 'Cloudly',
    category: 'Backend',
    description:
      'Design scalable REST APIs using Node.js and Express.js, optimize MySQL relational schemas, write automated unit tests, and deploy microservices using Docker and AWS.',
    min_experience: 2.0,
    status: 'OPEN',
    mandatorySkills: ['nodejs', 'expressjs', 'mysql', 'rest-apis'],
    optionalSkills: ['docker', 'aws', 'jest']
  },
  {
    title: 'Frontend Engineer (React)',
    company: 'Apex Labs',
    category: 'Frontend',
    description:
      'Craft accessible, responsive UI components with React, HTML5, CSS3, and Tailwind CSS. Translate Figma designs into clean production code and integrate RESTful APIs.',
    min_experience: 1.0,
    status: 'OPEN',
    mandatorySkills: ['react', 'javascript', 'html5', 'css3', 'tailwind-css'],
    optionalSkills: ['typescript', 'figma', 'git']
  },
  {
    title: 'Data Analyst',
    company: 'DataWorks',
    category: 'Data',
    description:
      'Analyze relational datasets using SQL and Python, build executive dashboards, uncover product trends, and collaborate with cross-functional stakeholders.',
    min_experience: 1.0,
    status: 'OPEN',
    mandatorySkills: ['python', 'sql', 'data-analysis'],
    optionalSkills: ['machine-learning', 'communication']
  },
  {
    title: 'DevOps & Cloud Engineer',
    company: 'InfraScale',
    category: 'DevOps',
    description:
      'Manage Linux-based cloud infrastructure on AWS, containerize services with Docker, automate CI/CD pipelines with Git, and support Node.js production workloads.',
    min_experience: 2.5,
    status: 'OPEN',
    mandatorySkills: ['docker', 'aws', 'linux'],
    optionalSkills: ['git', 'nodejs', 'python']
  },
  {
    title: 'QA Automation Engineer',
    company: 'Testify',
    category: 'QA',
    description:
      'Develop automated test suites using Jest, Postman, and JavaScript. Validate REST API contracts and ensure regression coverage before every release.',
    min_experience: 1.5,
    status: 'CLOSED',
    mandatorySkills: ['unit-testing', 'jest', 'javascript'],
    optionalSkills: ['postman', 'git', 'rest-apis']
  }
];

module.exports = { CANONICAL_SKILLS, DEMO_JOBS };
