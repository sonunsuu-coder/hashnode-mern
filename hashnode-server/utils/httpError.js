/**
 * Creates an Error carrying an HTTP status and optional field-level details,
 * so controllers can `throw httpError(403, '...')` and let the error
 * middleware build a consistent JSON response.
 */
const httpError = (status, message, details) => {
  const error = new Error(message);
  error.status = status;
  if (details) error.details = details;
  return error;
};

module.exports = httpError;
