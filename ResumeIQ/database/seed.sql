-- ResumeIQ seed data: skill catalogue only (no users, no passwords).
USE resumeiq;
INSERT IGNORE INTO Skills (name, normalized_name, family) VALUES
('JavaScript','javascript','TECHNICAL'),('TypeScript','typescript','TECHNICAL'),('Python','python','TECHNICAL'),
('Java','java','TECHNICAL'),('C++','cpp','TECHNICAL'),('SQL','sql','TECHNICAL'),('HTML5','html5','TECHNICAL'),('CSS3','css3','TECHNICAL'),
('React','react','TOOL'),('Node.js','nodejs','TOOL'),('Express.js','expressjs','TOOL'),('Tailwind CSS','tailwind-css','TOOL'),
('MySQL','mysql','TOOL'),('MongoDB','mongodb','TOOL'),('Git','git','TOOL'),('Docker','docker','TOOL'),('AWS','aws','TOOL'),
('REST APIs','rest-apis','TECHNICAL'),('Unit Testing','unit-testing','TECHNICAL'),('Jest','jest','TOOL'),('Postman','postman','TOOL'),
('Figma','figma','TOOL'),('Linux','linux','TOOL'),('Machine Learning','machine-learning','DOMAIN'),('Data Analysis','data-analysis','DOMAIN'),
('Communication','communication','SOFT'),('Teamwork','teamwork','SOFT'),('Problem Solving','problem-solving','SOFT'),
('Time Management','time-management','SOFT'),('Leadership','leadership','SOFT');
