/**
 * Abstract base class for application-level errors
 * Extends Error and provides safe JSON serialization for client responses
 */
class AppError extends Error {
  #httpStatus;
  #safeMessage;

  constructor(safeMessage = 'An unexpected error occurred.', httpStatus = 500, details = null) {
    super(safeMessage);
    this.name = this.constructor.name;
    this.#httpStatus = httpStatus;
    this.#safeMessage = safeMessage;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }

  get httpStatus() {
    return this.#httpStatus;
  }

  get safeMessage() {
    return this.#safeMessage;
  }

  toResponse() {
    return {
      success: false,
      error: {
        type: this.name,
        message: this.#safeMessage,
        status: this.#httpStatus,
        details: this.details || undefined
      }
    };
  }
}

module.exports = AppError;
