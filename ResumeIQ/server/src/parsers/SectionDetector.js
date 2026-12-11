const SECTION_PATTERNS = {
  Summary: /\b(summary|professional\s+summary|career\s+objective|objective|profile|about\s+me)\b/i,
  Experience: /\b(experience|work\s+experience|professional\s+experience|employment\s+history|work\s+history|internships?)\b/i,
  Education: /\b(education|academic\s+background|academic\s+qualifications|qualifications|degree)\b/i,
  Skills: /\b(skills|technical\s+skills|core\s+competencies|technologies|tech\s+stack|proficiencies)\b/i,
  Projects: /\b(projects|academic\s+projects|personal\s+projects|key\s+projects|portfolio)\b/i,
  Certifications: /\b(certifications?|licenses?|credentials|courses|awards)\b/i
};

const STANDARD_SECTIONS = ['Summary', 'Experience', 'Education', 'Skills', 'Projects', 'Certifications'];

function detectSections(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const detected = new Set();
  const sectionBuckets = {
    Header: [],
    Summary: [],
    Experience: [],
    Education: [],
    Skills: [],
    Projects: [],
    Certifications: []
  };

  let currentSection = 'Header';

  for (const line of lines) {
    let matchedHeading = null;
    // Check if the line is short enough to be a heading (<= 55 chars)
    if (line.length <= 55) {
      for (const [sectionName, regex] of Object.entries(SECTION_PATTERNS)) {
        if (regex.test(line.replace(/[:\-–_|]/g, '').trim())) {
          matchedHeading = sectionName;
          break;
        }
      }
    }

    if (matchedHeading) {
      detected.add(matchedHeading);
      currentSection = matchedHeading;
    } else {
      sectionBuckets[currentSection].push(line);
    }
  }

  // Fallback check on full text in case sections didn't sit on isolated lines
  for (const [sectionName, regex] of Object.entries(SECTION_PATTERNS)) {
    if (regex.test(rawText)) {
      detected.add(sectionName);
    }
  }

  const missingSections = STANDARD_SECTIONS.filter((s) => !detected.has(s));

  // Detect contact details
  const hasEmail = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(rawText);
  const hasPhone = /(\+?\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3}[\s.-]?\d{3,4}/.test(rawText);
  const hasLinks = /(linkedin\.com|github\.com|portfolio|https?:\/\/)/i.test(rawText);

  // Estimate years of experience
  let estimatedYears = 0;
  const expMatches = rawText.match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)/i);
  if (expMatches) {
    estimatedYears = parseFloat(expMatches[1]) || 0;
  } else {
    const yearRanges = [...rawText.matchAll(/\b(20\d{2})\s*[-–to]+\s*(20\d{2}|present|current)\b/gi)];
    if (yearRanges.length > 0) {
      const currentYear = new Date().getFullYear();
      let total = 0;
      for (const m of yearRanges) {
        const start = parseInt(m[1], 10);
        const end = /present|current/i.test(m[2]) ? currentYear : parseInt(m[2], 10);
        if (end >= start && end - start <= 20) {
          total += Math.max(0.5, end - start);
        }
      }
      estimatedYears = Math.min(20, Math.round(total * 10) / 10);
    } else if (detected.has('Experience')) {
      estimatedYears = 1.0;
    }
  }

  return {
    detectedSections: [...detected],
    missingSections,
    sectionBuckets,
    contact: { hasEmail, hasPhone, hasLinks },
    estimatedYears
  };
}

module.exports = { detectSections, STANDARD_SECTIONS };
