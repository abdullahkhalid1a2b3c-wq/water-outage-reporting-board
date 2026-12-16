export default function FormField({ id, label, required = false, error, children, hint }) {
  return (
    <div className="form-group">
      <label htmlFor={id}>
        {label} {required && <abbr title="required">*</abbr>}
      </label>
      {children}
      {hint && <small style={{ color: 'var(--grey-600)', fontSize: '0.78rem' }}>{hint}</small>}
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
