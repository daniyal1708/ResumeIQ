const mammoth = require('mammoth');
const ResumeParser = require('./ResumeParser');
const FileError = require('../errors/FileError');

class DocxResumeParser extends ResumeParser {
  async parse(buffer, catalogSkills = []) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      const rawText = (result && result.value ? result.value : '').replace(/\u0000/g, '').trim();
      if (!rawText || rawText.replace(/\s+/g, '').length < 20) {
        throw new FileError('No readable text found in this file', 422);
      }
      this.text = rawText;
      const sections = this.detectSections(rawText);
      const skills = this.extractSkills(rawText, catalogSkills);
      return {
        rawText,
        pageCount: Math.max(1, Math.ceil(rawText.split(/\s+/).length / 450)),
        sections,
        skills
      };
    } catch (err) {
      if (err instanceof FileError) throw err;
      throw new FileError('No readable text found in this file', 422);
    }
  }
}

module.exports = DocxResumeParser;
