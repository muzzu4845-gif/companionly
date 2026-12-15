import { useId } from 'react';

export function Field({ label, hint, error, required, children, htmlFor }) {
  return (
    <div>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label} {required && <span className="text-accent-500">*</span>}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-navy-500">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}

export function Input({ label, error, hint, required, className = '', id, ...props }) {
  const generated = useId();
  const inputId = id || props.name || generated;
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={inputId}>
      <input
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        className={`input ${error ? 'border-rose-300' : ''} ${className}`}
        {...props}
      />
    </Field>
  );
}

export function Textarea({ label, error, hint, required, className = '', rows = 4, id, ...props }) {
  const generated = useId();
  const inputId = id || props.name || generated;
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={inputId}>
      <textarea
        id={inputId}
        rows={rows}
        required={required}
        aria-invalid={error ? true : undefined}
        className={`input resize-y ${error ? 'border-rose-300' : ''} ${className}`}
        {...props}
      />
    </Field>
  );
}

export function Select({ label, error, hint, required, children, className = '', id, ...props }) {
  const generated = useId();
  const inputId = id || props.name || generated;
  return (
    <Field label={label} error={error} hint={hint} required={required} htmlFor={inputId}>
      <select
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        className={`input cursor-pointer ${error ? 'border-rose-300' : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
}

export function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-navy-800/10 p-4 transition hover:border-brand-300">
      <span>
        <span className="block text-sm font-semibold text-navy-800">{label}</span>
        {description && <span className="mt-0.5 block text-xs leading-relaxed text-navy-500">{description}</span>}
      </span>
      <span className="relative mt-0.5 shrink-0">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="block h-6 w-11 rounded-full bg-navy-800/15 transition peer-checked:bg-brand-500" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}
