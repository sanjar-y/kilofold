export const buttonClass = {
  primary: 'rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-40',
  small: 'rounded border border-slate-300 px-2 py-1 text-sm hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-30',
  link: 'text-sm text-slate-600 underline hover:text-slate-900',
};

export const inputClass = 'mt-2 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm';

export const Panel = ({ children, className = '' }) => (
  <div className={`mt-2 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 ${className}`}>{children}</div>
);

export const Field = ({ label, htmlFor, children, className = '' }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-slate-700" htmlFor={htmlFor}>{label}</label>
    {children}
  </div>
);

export function Segmented({ label, options, value, onChange, className = '' }) {
  return (
    <div className={className} role="group" aria-label={label}>
      <span className="block text-sm font-medium text-slate-700">{label}</span>
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            disabled={o.disabled}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`rounded-lg border px-3 py-1.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40 ${value === o.value ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white hover:border-indigo-400'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** aria-live progress line plus per-file error list. */
export function Status({ busy, label = 'Working', done = 0, total = 0, errors = [] }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <div className="mt-3">
      <p className="min-h-[1.25rem] text-sm text-slate-600" role="status" aria-live="polite">
        {busy ? `${label}${total > 1 ? ` ${Math.min(done + 1, total)} of ${total}` : ''}…` : ''}
      </p>
      {busy && total > 1 && (
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-indigo-600 transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
      {errors.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-red-700" role="alert">
          {errors.map((e) => <li key={e}>{e}</li>)}
        </ul>
      )}
    </div>
  );
}
