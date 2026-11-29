# GitHub Upload Guide (for both members)

Follow the CEP Git rules: repo before proposal, 15+ meaningful commits per member on 5+ different days, feature branches merged by pull request reviewed by the other member, each member commits from their own account.

## 1. Create the repository (Member 1)
1. GitHub -> New repository -> name `resumeiq` -> Public or Private -> do NOT add files.
2. Settings -> Collaborators -> add Member 2 and the instructor (Engr. Saad Mazhar Khan).

## 2. First commit: skeleton + README
```bash
git init -b main
git add README.md .gitignore .env.example
git commit -m "Add project skeleton with README, .gitignore and env template"
git remote add origin https://github.com/<username>/resumeiq.git
git push -u origin main
```

## 3. Documentation commits (separate branch + pull request)
```bash
git checkout -b docs/srs-sds
git add docs/SRS.pdf
git commit -m "Add SRS (requirements baseline v1.0) to docs folder"
git add docs/SDS.pdf docs/diagrams
git commit -m "Add SDS with architecture, class and ER diagrams"
git add docs/sketches docs/Low-Fidelity-Prototype.pdf
git commit -m "Add low-fidelity wireframes S1-S6 and user flow"
git add docs/Project-Proposal.pdf docs/UML-Diagrams.pdf
git commit -m "Add approved project proposal and combined UML diagrams"
git add database/schema.sql database/seed.sql
git commit -m "Add 11-table MySQL schema and skill catalogue seed script"
git push -u origin docs/srs-sds
```
Open a pull request on GitHub; Member 2 reviews and merges it.

## 4. Progress log (every week)
Add one row to `PROGRESS_LOG.md` (date, work done, who, problems, next step, commit link) and commit: `Add week 1 progress log entry`.

## 5. Screenshots for the assignment
Take screenshots of: the repo home page (README shown), the `docs/` folder, the commit history, and the branches / pull request page. Paste them into the placeholder in Task 5 of the assignment.

## 6. Never commit
`.env`, passwords, API keys, `node_modules`, uploaded resumes, compiled files.
