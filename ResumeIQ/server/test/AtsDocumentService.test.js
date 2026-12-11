const test = require('node:test');
const assert = require('node:assert/strict');
const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');
const ValidationError = require('../src/errors/ValidationError');
const atsDocumentService = require('../src/services/AtsDocumentService');

const resume = {
  contact: {
    name: 'Ada Lovelace',
    email: 'ada@example.com',
    phone: '',
    location: 'London',
    links: ['linkedin.com/in/ada']
  },
  summary: 'Software engineer with experience building React interfaces.',
  skills: [{ group: 'Technical', items: ['React', 'JavaScript'] }],
  experience: [{
    title: 'Software Engineer',
    company: 'Example Labs',
    dates: '2021 - 2024',
    location: 'London',
    bullets: [{ text: 'Built a React application used by 200 students.' }]
  }],
  projects: [],
  education: [{
    institution: 'State University',
    degree: 'BSc',
    field: 'Computer Science',
    dates: '2017 - 2021',
    details: []
  }]
};

test('ATS DOCX and PDF exports produce real document files', async () => {
  const [docx, pdf] = await Promise.all([
    atsDocumentService.toDocx(resume),
    atsDocumentService.toPdf(resume)
  ]);
  assert.equal(docx.subarray(0, 2).toString(), 'PK');
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-');
  const [docxText, pdfContent] = await Promise.all([
    mammoth.extractRawText({ buffer: docx }),
    pdfParse(Uint8Array.from(pdf))
  ]);
  for (const section of ['CONTACT', 'PROFESSIONAL SUMMARY', 'TECHNICAL SKILLS', 'EXPERIENCE', 'EDUCATION']) {
    assert.match(docxText.value, new RegExp(section));
    assert.match(pdfContent.text, new RegExp(section));
  }
  assert.match(docxText.value, /Built a React application used by 200 students/);
  assert.match(pdfContent.text, /Built a React application used by 200 students/);
});

test('ATS export rejects malformed section data', async () => {
  await assert.rejects(
    atsDocumentService.toPdf({ ...resume, skills: 'React, JavaScript' }),
    ValidationError
  );
});

test('plain text conversion exports the selected Resume or CV title in DOCX and PDF', async () => {
  const text = 'Ada Lovelace\n\nEXPERIENCE\nBuilt a React application.';
  const [docx, pdf] = await Promise.all([
    atsDocumentService.toPlainTextDocx({ text, title: 'CURRICULUM VITAE' }),
    atsDocumentService.toPlainTextPdf({ text, title: 'CURRICULUM VITAE' })
  ]);
  const [docxText, pdfContent] = await Promise.all([
    mammoth.extractRawText({ buffer: docx }),
    pdfParse(Uint8Array.from(pdf))
  ]);
  assert.match(docxText.value, /CURRICULUM VITAE/);
  assert.match(docxText.value, /Built a React application/);
  assert.match(pdfContent.text, /CURRICULUM VITAE/);
  assert.match(pdfContent.text, /Built a React application/);
});

test('plain text conversion rejects empty documents', async () => {
  await assert.rejects(
    atsDocumentService.toPlainTextDocx({ text: '  ', title: 'RESUME' }),
    ValidationError
  );
});
