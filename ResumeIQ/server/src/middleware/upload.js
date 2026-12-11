const path = require('path');
const multer = require('multer');
const env = require('../config/env');
const FileError = require('../errors/FileError');

const ALLOWED_MIMES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.MAX_UPLOAD_MB * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const validExt = ext === '.pdf' || ext === '.docx';
    const validMime = ALLOWED_MIMES.has(file.mimetype) || file.mimetype === 'application/octet-stream';

    if (!validExt || !validMime) {
      return cb(new FileError(`Invalid file type. Only PDF and DOCX files up to ${env.MAX_UPLOAD_MB} MB are allowed.`, 415));
    }
    return cb(null, true);
  }
});

module.exports = upload;
