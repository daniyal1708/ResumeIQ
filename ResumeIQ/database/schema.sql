-- ResumeIQ relational schema (MySQL 8.0+).
-- Select the target database before applying this file.

CREATE TABLE IF NOT EXISTS Users (
  user_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('JOB_SEEKER','ADMIN') NOT NULL DEFAULT 'JOB_SEEKER',
  headline VARCHAR(180) NULL,
  education TEXT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  failed_login_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
  locked_until DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role_active (role, is_active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Resumes (
  resume_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  version_no INT UNSIGNED NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  raw_text LONGTEXT NOT NULL,
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
  CONSTRAINT uq_resume_version UNIQUE (user_id, version_no),
  INDEX idx_resumes_user_uploaded (user_id, uploaded_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Skills (
  skill_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  normalized_name VARCHAR(120) NOT NULL UNIQUE,
  family ENUM('TECHNICAL','SOFT','DOMAIN','TOOL','OTHER') NOT NULL DEFAULT 'OTHER',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ResumeSkills (
  resume_id BIGINT UNSIGNED NOT NULL,
  skill_id BIGINT UNSIGNED NOT NULL,
  proficiency ENUM('EXISTING','PARTIAL','UNVERIFIED') NOT NULL DEFAULT 'UNVERIFIED',
  evidence VARCHAR(500) NULL,
  PRIMARY KEY (resume_id, skill_id),
  CONSTRAINT fk_rs_resume FOREIGN KEY (resume_id) REFERENCES Resumes(resume_id) ON DELETE CASCADE,
  CONSTRAINT fk_rs_skill FOREIGN KEY (skill_id) REFERENCES Skills(skill_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Jobs (
  job_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  created_by BIGINT UNSIGNED NOT NULL,
  title VARCHAR(180) NOT NULL,
  company VARCHAR(180) NOT NULL,
  category VARCHAR(100) NULL,
  description TEXT NOT NULL,
  min_experience DECIMAL(4,1) NOT NULL DEFAULT 0,
  status ENUM('OPEN','CLOSED','DRAFT') NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_jobs_creator FOREIGN KEY (created_by) REFERENCES Users(user_id) ON DELETE RESTRICT,
  INDEX idx_jobs_status_category (status, category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS JobSkills (
  job_id BIGINT UNSIGNED NOT NULL,
  skill_id BIGINT UNSIGNED NOT NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (job_id, skill_id),
  CONSTRAINT fk_js_job FOREIGN KEY (job_id) REFERENCES Jobs(job_id) ON DELETE CASCADE,
  CONSTRAINT fk_js_skill FOREIGN KEY (skill_id) REFERENCES Skills(skill_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Analyses (
  analysis_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id BIGINT UNSIGNED NOT NULL,
  quality_score DECIMAL(5,2) NOT NULL,
  ats_score DECIMAL(5,2) NOT NULL,
  strengths JSON NULL,
  weaknesses JSON NULL,
  missing_sections JSON NULL,
  writing_pattern ENUM('LOW','MEDIUM','HIGH') NULL,
  score_breakdown JSON NULL,
  ai_status ENUM('NOT_REQUESTED','COMPLETED','UNAVAILABLE') NOT NULL DEFAULT 'NOT_REQUESTED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_analyses_resume FOREIGN KEY (resume_id) REFERENCES Resumes(resume_id) ON DELETE CASCADE,
  INDEX idx_analyses_resume_created (resume_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS JobMatches (
  match_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  resume_id BIGINT UNSIGNED NOT NULL,
  job_id BIGINT UNSIGNED NOT NULL,
  compatibility_score DECIMAL(5,2) NOT NULL,
  matched_skills JSON NULL,
  partial_skills JSON NULL,
  missing_skills JSON NULL,
  explanation TEXT NULL,
  calculated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_matches_resume FOREIGN KEY (resume_id) REFERENCES Resumes(resume_id) ON DELETE CASCADE,
  CONSTRAINT fk_matches_job FOREIGN KEY (job_id) REFERENCES Jobs(job_id) ON DELETE CASCADE,
  CONSTRAINT uq_match_resume_job UNIQUE (resume_id, job_id),
  INDEX idx_matches_rank (compatibility_score)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Recommendations (
  recommendation_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  analysis_id BIGINT UNSIGNED NOT NULL,
  skill_id BIGINT UNSIGNED NULL,
  kind ENUM('WORDING','LEARNING','PROJECT','CAREER') NOT NULL,
  content TEXT NOT NULL,
  priority TINYINT UNSIGNED NOT NULL DEFAULT 3,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recommendations_analysis FOREIGN KEY (analysis_id) REFERENCES Analyses(analysis_id) ON DELETE CASCADE,
  CONSTRAINT fk_recommendations_skill FOREIGN KEY (skill_id) REFERENCES Skills(skill_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Applications (
  application_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  job_id BIGINT UNSIGNED NOT NULL,
  status ENUM('SAVED','APPLIED','INTERVIEW','OFFER','REJECTED') NOT NULL DEFAULT 'SAVED',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_applications_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_applications_job FOREIGN KEY (job_id) REFERENCES Jobs(job_id) ON DELETE CASCADE,
  CONSTRAINT uq_application_user_job UNIQUE (user_id, job_id),
  INDEX idx_applications_status (user_id, status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Notifications (
  notification_id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT UNSIGNED NOT NULL,
  job_id BIGINT UNSIGNED NOT NULL,
  message VARCHAR(500) NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_job FOREIGN KEY (job_id) REFERENCES Jobs(job_id) ON DELETE CASCADE,
  INDEX idx_notifications_user_read (user_id, is_read, created_at)
) ENGINE=InnoDB;

-- Account lockout (FR-04) returns HTTP 423 while locked_until is in the future.
-- Application transition rule is enforced in the service/domain method:
-- SAVED -> APPLIED -> INTERVIEW -> OFFER or REJECTED.
-- REJECTED is allowed only from INTERVIEW; all other transitions return HTTP 409.
