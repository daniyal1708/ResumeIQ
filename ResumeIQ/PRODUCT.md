# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React, HTML5, CSS3, Tailwind CSS; Node.js 22+ and Express REST API; MySQL 8 with a local JSON fallback for development.

## Users

Job seekers who want practical feedback on a resume and guidance about career directions and skills to develop.

## Product Purpose

ResumeIQ converts a PDF or DOCX resume into an explainable quality and ATS-readiness report, resume-informed career directions, and suggested skills to develop. It is an educational MVP, and recommendations are not official ATS results, verified vacancies, or hiring decisions.

## Positioning

ResumeIQ combines resume evidence, explainable estimates, and rule-based career guidance in one workflow. It is designed to support career reflection and resume improvement rather than present a resume as definitively ATS-compliant or as a guaranteed path to employment.

## Operating Context

Users create or sign into an account, upload an English resume in PDF or DOCX format up to 5 MB, review an analysis, and use the resulting career or skill guidance. Administrators may manage platform activity. The app runs locally or on Railway, with MySQL and persistent resume storage for production.

## Capabilities and Constraints

- Resume upload and text extraction for PDF and DOCX files.
- Explainable quality and ATS-readiness scoring.
- Resume-informed career directions and suggested skill gaps.
- Optional Gemini integration behind an adapter; rule-based guidance remains functional without AI.
- JWT authentication and bcrypt password hashing.
- A 5 MB upload limit and English-resume scope.
- Scores are estimates and must display their reasons.
- Career suggestions are inferred from resume evidence and are not job listings.
- Resume privacy, retention, deletion, backup, and legal compliance remain deployment responsibilities.

## Brand Commitments

- Product name: ResumeIQ.
- Tone: educational, explainable, and cautious.
- Official ATS status and hiring decisions must not be implied.

## Evidence on Hand

- Project README and deployment documentation in the repository.
- Assignment documents and low-fidelity prototype assets under `docs/`.
- Implemented React client, Express API, database schema and seed, tests, and production build configuration.
- No verified testimonials, employers, benchmarks, hiring outcomes, or public customer evidence are claimed.

## Product Principles

- Explain recommendations and show the evidence behind scores.
- Keep core resume analysis useful when optional AI is unavailable.
- Preserve the user's confidence without presenting estimates as facts.
- Protect resume data and keep privacy responsibilities explicit.
- Separate career guidance from verified vacancy or hiring decisions.
