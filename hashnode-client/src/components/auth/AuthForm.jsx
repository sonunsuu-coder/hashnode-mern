import { useState } from 'react';
import ErrorMessage from '../common/ErrorMessage.jsx';
import { getErrorMessage } from '../../api/axios.js';

/**
 * Shared form shell for Login and Register: renders the configured fields,
 * shows API errors, and keeps the submit button disabled while in flight.
 */
export default function AuthForm({ title, subtitle, fields, submitLabel, onSubmit, footer }) {
  const [values, setValues] = useState(() =>
    fields.reduce((accumulator, field) => ({ ...accumulator, [field.name]: '' }), {})
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await onSubmit(values);
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1 className="auth-title">{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}

        <form className="form" onSubmit={handleSubmit} noValidate>
          <ErrorMessage message={error} />

          {fields.map((field) => (
            <label key={field.name} className="field">
              <span className="field-label">{field.label}</span>
              <input
                className="input"
                type={field.type || 'text'}
                name={field.name}
                value={values[field.name]}
                onChange={handleChange}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                minLength={field.minLength}
                required
              />
              {field.hint && <span className="field-hint">{field.hint}</span>}
            </label>
          ))}

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Please wait…' : submitLabel}
          </button>
        </form>

        {footer && <div className="auth-footer">{footer}</div>}
      </div>
    </div>
  );
}
