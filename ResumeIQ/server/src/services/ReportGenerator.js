const PDFDocument = require('pdfkit');

class ReportGenerator {
  toPdf({ user, resume, analysis, recommendations = [], careerRecommendations = [] }) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({ margin: 48, size: 'A4' });
        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        // Header
        doc.rect(0, 0, doc.page.width, 82).fill('#16325B');
        doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('ResumeIQ — Analysis Report', 48, 22);
        doc.fontSize(10).font('Helvetica').text(
          `Candidate: ${user.full_name}  |  Resume v${resume.version_no} (${resume.original_filename})  |  Generated: ${new Date().toLocaleDateString()}`,
          48, 52
        );

        doc.moveDown(3);
        doc.fillColor('#1E293B');

        // Summary Scores
        doc.fontSize(14).font('Helvetica-Bold').text('1. Executive Score Summary');
        doc.moveDown(0.4);
        doc.fontSize(11).font('Helvetica')
          .text(`Quality Score: ${analysis.quality_score} / 100`)
          .text(`ATS Readiness: ${analysis.ats_score}%`)
          .text(`Writing-Pattern Indicator: ${analysis.writing_pattern} (Experimental. Not proof of AI authorship.)`);

        if (analysis.score_breakdown?.qualityReasons?.length) {
          doc.moveDown(0.4);
          doc.fontSize(10).fillColor('#475569');
          for (const r of analysis.score_breakdown.qualityReasons) {
            doc.text(`• ${r}`);
          }
        }

        // Strengths & Missing Sections
        doc.moveDown(1);
        doc.fillColor('#1E293B').fontSize(14).font('Helvetica-Bold').text('2. Strengths & Missing Sections');
        doc.moveDown(0.4);
        doc.fontSize(11).font('Helvetica');
        for (const s of analysis.strengths || []) {
          doc.fillColor('#15803D').text(`✓ ${s}`);
        }
        if ((analysis.missing_sections || []).length > 0) {
          doc.moveDown(0.3);
          for (const m of analysis.missing_sections) {
            doc.fillColor('#B91C1C').text(`✗ Missing section: ${m}`);
          }
        } else {
          doc.fillColor('#15803D').text('✓ All standard resume sections detected.');
        }

        // Weak Lines
        if ((analysis.weaknesses || []).length > 0) {
          doc.moveDown(1);
          doc.fillColor('#1E293B').fontSize(14).font('Helvetica-Bold').text('3. Flagged Weak Lines & Suggested Rewrites');
          doc.moveDown(0.4);
          doc.fontSize(10).font('Helvetica');
          for (const w of analysis.weaknesses) {
            doc.fillColor('#9A3412').text(`Original: "${w.original}"`);
            doc.fillColor('#15803D').text(`Suggested: → ${w.suggested}`);
            doc.fillColor('#64748B').text(`Reason: ${w.reason}`);
            doc.moveDown(0.4);
          }
        }

        // Suggestions
        if (recommendations.length > 0) {
          doc.moveDown(0.8);
          doc.fillColor('#1E293B').fontSize(14).font('Helvetica-Bold').text('4. Wording & Career Suggestions');
          doc.moveDown(0.4);
          doc.fontSize(10).font('Helvetica').fillColor('#334155');
          for (const rec of recommendations) {
            doc.text(`• [${rec.kind}] ${rec.content}`);
          }
        }

        // Resume-informed career directions
        if (careerRecommendations.length > 0) {
          doc.moveDown(1);
          doc.fillColor('#1E293B').fontSize(14).font('Helvetica-Bold').text('5. Resume-Informed Career Directions');
          doc.moveDown(0.4);
          doc.fontSize(10).font('Helvetica').fillColor('#334155');
          for (const role of careerRecommendations.slice(0, 5)) {
            doc.fillColor('#1E293B').font('Helvetica-Bold').text(role.title);
            doc.fillColor('#475569').font('Helvetica').text(role.fitReason);
            if (role.evidenceSkills?.length) doc.text(`Evidence skills: ${role.evidenceSkills.join(', ')}`);
            if (role.growthAreas?.length) doc.text(`Skills to explore: ${role.growthAreas.join(', ')}`);
            if (role.nextSteps?.length) doc.text(`Next step: ${role.nextSteps[0]}`);
            doc.moveDown(0.4);
          }
          doc.fillColor('#64748B').text('These are career directions, not verified vacancies or guarantees of employment.');
        }

        doc.moveDown(1);
        doc.fillColor('#1E293B').fontSize(14).font('Helvetica-Bold').text('Internationally Readable Resume Checklist');
        doc.moveDown(0.4);
        doc.fontSize(10).font('Helvetica').fillColor('#334155')
          .text('• Use clear section headings and an ATS-readable layout.')
          .text('• Lead with relevant experience and describe outcomes supported by evidence.')
          .text('• Keep spelling, grammar, dates, and formatting consistent.')
          .text('• Adapt personal details and conventions to the target country and industry.');
        doc.moveDown(0.8);
        doc.fontSize(9).fillColor('#64748B').text(
          'Email addresses, phone numbers, and LinkedIn URLs are removed from resume excerpts sent to AI providers. Review all AI suggestions for accuracy before using them.'
        );

        doc.moveDown(1.5);
        doc.fontSize(9).fillColor('#64748B').text(
          'Disclaimer: Scores are estimates, not official ATS results. ResumeIQ provides career guidance; it does not make hiring decisions.'
        );

        doc.end();
      } catch (err) {
        reject(err);
      }
    });
  }
}

module.exports = new ReportGenerator();
