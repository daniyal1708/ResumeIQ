const pdfParse = require('pdf-parse');
const ResumeParser = require('./ResumeParser');
const FileError = require('../errors/FileError');

class PdfResumeParser extends ResumeParser {
  async parse(buffer, catalogSkills = []) {
    try {
      const data = await pdfParse(buffer);
      const rawText = (data && data.text ? data.text : '').replace(/\u0000/g, '').trim();
      if (!rawText || rawText.replace(/\s+/g, '').length < 20) {
        throw new FileError('No readable text found in this file', 422);
      }
      this.text = rawText;
      const sections = this.detectSections(rawText);
      const skills = this.extractSkills(rawText, catalogSkills);
      return {
        rawText,
        pageCount: data.numpages || 1,
        sections,
        skills
      };
    } catch (err) {
      if (err instanceof FileError) throw err;
      throw new FileError('No readable text found in this file', 422);
    }
  }
}

module.exports = PdfResumeParser;
