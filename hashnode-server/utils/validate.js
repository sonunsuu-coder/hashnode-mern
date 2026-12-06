const httpError = require('./httpError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Trims and validates a required string; throws a 400 otherwise. */
const requireString = (value, field, { min = 1, max = Infinity } = {}) => {
  if (typeof value !== 'string' || value.trim().length < min) {
    throw httpError(400, `${field} is required`, { field });
  }
  const trimmed = value.trim();
  if (trimmed.length > max) {
    throw httpError(400, `${field} must be at most ${max} characters`, { field });
  }
  return trimmed;
};

/** Validates an optional string; `undefined` means "not supplied". */
const optionalString = (value, field, { max = Infinity, allowEmpty = true } = {}) => {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== 'string') {
    throw httpError(400, `${field} must be a string`, { field });
  }
  const trimmed = value.trim();
  if (!allowEmpty && trimmed.length === 0) {
    throw httpError(400, `${field} cannot be empty`, { field });
  }
  if (trimmed.length > max) {
    throw httpError(400, `${field} must be at most ${max} characters`, { field });
  }
  return trimmed;
};

/** Validates an optional absolute http(s) URL, allowing '' to clear a field. */
const optionalUrl = (value, field) => {
  const trimmed = optionalString(value, field, { max: 2048 });
  if (trimmed === undefined || trimmed === '') return trimmed;

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw httpError(400, `${field} must be a valid URL`, { field });
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw httpError(400, `${field} must be an http(s) URL`, { field });
  }
  return trimmed;
};

const isEmail = (value) => typeof value === 'string' && EMAIL_RE.test(value.trim());

module.exports = { requireString, optionalString, optionalUrl, isEmail };
