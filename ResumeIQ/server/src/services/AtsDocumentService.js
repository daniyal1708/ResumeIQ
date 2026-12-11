const PDFDocument = require('pdfkit');
const {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun
} = require('docx');
const ValidationError = require('../errors/ValidationError');

function text(value, field, limit = 3000) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new ValidationError(`The ATS resume contains an invalid ${field}.`);
  }
  return String(value).trim().slice(0, limit);
}

function list(value, field, mapper) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new ValidationError(`The ATS resume ${field} must be a list.`);
  return value.slice(0, 100).map(mapper).filter(Boolean);
}

function bullets(value, field) {
  return list(value, field, (item) => {
    const bullet = typeof item === 'string' ? item : item?.text;
    const result = text(bullet, `${field} bullet`, 1500);
    return result ? { text: result } : null;
  });
}

function normalizeAtsResume(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError('Provide the ATS resume to export.');
  }
  const contact = input.contact || {};
  const resume = {
    contact: {
      name: text(contact.name, 'contact name', 180),
      email: text(contact.email, 'email', 254),
      phone: text(contact.phone, 'phone', 80),
      location: text(contact.location, 'location', 180),
      links: list(contact.links, 'contact links', (item) => text(item, 'contact link', 300)).filter(Boolean)
    },
    summary: text(input.summary, 'professional summary'),
    skills: list(input.skills, 'skills', (group) => ({
      group: text(group?.group, 'skill group', 120),
      items: list(group?.items, 'skill group items', (item) => text(item, 'skill', 120)).filter(Boolean)
    })).filter((group) => group.group || group.items.length),
    experience: list(input.experience, 'experience', (item) => ({
      title: text(item?.title, 'experience title', 180),
      company: text(item?.company, 'employer', 180),
      dates: text(item?.dates, 'experience dates', 100),
      location: text(item?.location, 'experience location', 180),
      bullets: bullets(item?.bullets, 'experience')
    })).filter((item) => Object.values(item).some((value) => Array.isArray(value) ? value.length : Boolean(value))),
    projects: list(input.projects, 'projects', (item) => ({
      name: text(item?.name, 'project name', 180),
      title: text(item?.title, 'project title', 180),
      dates: text(item?.dates, 'project dates', 100),
      bullets: bullets(item?.bullets, 'projects')
    })).filter((item) => Object.values(item).some((value) => Array.isArray(value) ? value.length : Boolean(value))),
    education: list(input.education, 'education', (item) => ({
      institution: text(item?.institution, 'education institution', 180),
      degree: text(item?.degree, 'degree', 180),
      field: text(item?.field, 'field of study', 180),
      dates: text(item?.dates, 'education dates', 100),
      details: bullets(item?.details, 'education')
    })).filter((item) => Object.values(item).some((value) => Array.isArray(value) ? value.length : Boolean(value)))
  };
  const hasContact = Object.values(resume.contact).some((value) => Array.isArray(value) ? value.length : Boolean(value));
  if (!hasContact && !resume.summary && !resume.skills.length && !resume.experience.length && !resume.projects.length && !resume.education.length) {
    throw new ValidationError('The ATS resume does not contain enough information to export.');
  }
  return resume;
}

function contactLines(contact) {
  return [
    contact.name,
    [contact.email, contact.phone, contact.location].filter(Boolean).join(' | '),
    contact.links.join(' | ')
  ].filter(Boolean);
}

function entryHeading(item, type) {
  if (type === 'experience') {
    return [item.title, item.company, item.dates, item.location].filter(Boolean).join(' | ');
  }
  if (type === 'projects') return [item.name, item.title, item.dates].filter(Boolean).join(' | ');
  return [item.degree, item.field, item.institution, item.dates].filter(Boolean).join(' | ');
}

function pdfText(document, value, options = {}) {
  document.text(value, { lineGap: 2, ...options });
}

function normalizePlainTextDocument(input) {
  if (!input || typeof input.text !== 'string' || !input.text.trim()) {
    throw new ValidationError('Provide document text to export.');
  }
  const title = input.title === 'CURRICULUM VITAE' ? 'CURRICULUM VITAE' : 'RESUME';
  return {
    title,
    lines: input.text.replace(/\r/g, '').slice(0, 30000).split('\n').map((line) => line.trim())
  };
}

function isStandardHeading(line) {
  return /^(CONTACT|PROFESSIONAL SUMMARY|SUMMARY|PROFILE|SKILLS|TECHNICAL SKILLS|EXPERIENCE|WORK EXPERIENCE|PROJECTS|EDUCATION|CERTIFICATIONS|PUBLICATIONS|VOLUNTEER EXPERIENCE)$/i.test(line);
}

async function toPlainTextPdf(input) {
  const content = normalizePlainTextDocument(input);
  const document = new PDFDocument({ size: 'LETTER', margins: { top: 54, right: 58, bottom: 54, left: 58 } });
  const chunks = [];
  return new Promise((resolve, reject) => {
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('error', reject);
    document.on('end', () => resolve(Buffer.concat(chunks)));
    document.font('Helvetica-Bold').fontSize(18).text(content.title, { align: 'center' });
    document.moveDown(0.7);
    content.lines.forEach((line) => {
      if (!line) {
        document.moveDown(0.35);
      } else if (isStandardHeading(line)) {
        document.moveDown(0.45);
        document.font('Helvetica-Bold').fontSize(11).text(line.toUpperCase());
        document.moveDown(0.1);
      } else {
        document.font('Helvetica').fontSize(10).text(line, { lineGap: 2 });
      }
    });
    document.end();
  });
}

async function toPlainTextDocx(input) {
  const content = normalizePlainTextDocument(input);
  const paragraphs = [
    new Paragraph({ text: content.title, heading: HeadingLevel.TITLE, spacing: { after: 240 } })
  ];
  content.lines.forEach((line) => {
    if (!line) {
      paragraphs.push(new Paragraph({ text: '' }));
    } else if (isStandardHeading(line)) {
      paragraphs.push(new Paragraph({ text: line.toUpperCase(), heading: HeadingLevel.HEADING_1 }));
    } else {
      paragraphs.push(new Paragraph({ text: line, spacing: { after: 80 } }));
    }
  });
  return Packer.toBuffer(new Document({
    styles: {
      default: { document: { run: { font: 'Arial', size: 20 } } },
      heading1: { run: { font: 'Arial', size: 22, bold: true, color: '111111' } }
    },
    sections: [{
      properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } },
      children: paragraphs
    }]
  }));
}

async function toPdf(input) {
  const resume = normalizeAtsResume(input);
  const document = new PDFDocument({ size: 'LETTER', margins: { top: 54, right: 58, bottom: 54, left: 58 } });
  const chunks = [];
  return new Promise((resolve, reject) => {
    document.on('data', (chunk) => chunks.push(chunk));
    document.on('error', reject);
    document.on('end', () => resolve(Buffer.concat(chunks)));

    document.font('Helvetica-Bold').fontSize(15);
    pdfText(document, 'CONTACT');
    document.font('Helvetica').fontSize(10);
    for (const line of contactLines(resume.contact)) pdfText(document, line);

    const section = (heading, render) => {
      document.moveDown(0.7);
      document.font('Helvetica-Bold').fontSize(11);
      pdfText(document, heading);
      document.moveDown(0.15);
      document.font('Helvetica').fontSize(10);
      render();
    };

    if (resume.summary) section('PROFESSIONAL SUMMARY', () => pdfText(document, resume.summary));
    if (resume.skills.length) section('TECHNICAL SKILLS', () => {
      for (const group of resume.skills) pdfText(document, `${group.group}: ${group.items.join(', ')}`);
    });
    if (resume.experience.length) section('EXPERIENCE', () => {
      for (const item of resume.experience) {
        document.font('Helvetica-Bold');
        pdfText(document, entryHeading(item, 'experience'));
        document.font('Helvetica');
        for (const bullet of item.bullets) pdfText(document, `- ${bullet.text}`, { indent: 12 });
        document.moveDown(0.25);
      }
    });
    if (resume.projects.length) section('PROJECTS', () => {
      for (const item of resume.projects) {
        document.font('Helvetica-Bold');
        pdfText(document, entryHeading(item, 'projects'));
        document.font('Helvetica');
        for (const bullet of item.bullets) pdfText(document, `- ${bullet.text}`, { indent: 12 });
        document.moveDown(0.25);
      }
    });
    if (resume.education.length) section('EDUCATION', () => {
      for (const item of resume.education) {
        document.font('Helvetica-Bold');
        pdfText(document, entryHeading(item, 'education'));
        document.font('Helvetica');
        for (const detail of item.details) pdfText(document, `- ${detail.text}`, { indent: 12 });
        document.moveDown(0.25);
      }
    });
    document.end();
  });
}

async function toDocx(input) {
  const resume = normalizeAtsResume(input);
  const paragraphs = [];
  const addLine = (value, options = {}) => {
    if (value) paragraphs.push(new Paragraph({ children: [new TextRun({ text: value, ...options })], spacing: { after: 100 } }));
  };
  const addBullet = (value) => {
    paragraphs.push(new Paragraph({ text: value, bullet: { indent: 360, hanging: 180 }, spacing: { after: 80 } }));
  };
  const addSection = (heading, render) => {
    paragraphs.push(new Paragraph({
      text: heading,
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 240, after: 100 }
    }));
    render();
  };

  addSection('CONTACT', () => contactLines(resume.contact).forEach((line) => addLine(line)));
  if (resume.summary) addSection('PROFESSIONAL SUMMARY', () => addLine(resume.summary));
  if (resume.skills.length) addSection('TECHNICAL SKILLS', () => {
    for (const group of resume.skills) addLine(`${group.group}: ${group.items.join(', ')}`);
  });
  if (resume.experience.length) addSection('EXPERIENCE', () => {
    for (const item of resume.experience) {
      addLine(entryHeading(item, 'experience'), { bold: true });
      item.bullets.forEach((bullet) => addBullet(bullet.text));
    }
  });
  if (resume.projects.length) addSection('PROJECTS', () => {
    for (const item of resume.projects) {
      addLine(entryHeading(item, 'projects'), { bold: true });
      item.bullets.forEach((bullet) => addBullet(bullet.text));
    }
  });
  if (resume.education.length) addSection('EDUCATION', () => {
    for (const item of resume.education) {
      addLine(entryHeading(item, 'education'), { bold: true });
      item.details.forEach((detail) => addBullet(detail.text));
    }
  });

  const document = new Document({
    styles: {
      default: {
        document: {
          run: { font: 'Arial', size: 20 },
          paragraph: { spacing: { after: 100 } }
        },
        heading1: {
          run: { font: 'Arial', size: 22, bold: true, color: '111111' },
          paragraph: { spacing: { before: 240, after: 100 } }
        }
      }
    },
    sections: [{
      properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } },
      children: paragraphs
    }]
  });
  return Packer.toBuffer(document);
}

module.exports = { normalizeAtsResume, toDocx, toPdf, toPlainTextDocx, toPlainTextPdf };
