import { ChevronDown } from 'lucide-react';

export function Field({ label, required, error, hint, children, className = '', htmlFor }) {
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label className="field-label" htmlFor={htmlFor}>
          {label} {required && <span className="req">*</span>}
        </label>
      )}
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ icon: Icon, className = '', ...props }) {
  if (!Icon) return <input className={`input ${className}`} {...props} />;
  return (
    <div className={`input-wrap ${className}`}>
      <Icon size={16} className="input-icon" aria-hidden="true" />
      <input className="input has-icon" {...props} />
    </div>
  );
}

export function Select({ options = [], placeholder, className = '', ...props }) {
  return (
    <div className={`select-wrap ${className}`}>
      <select className={`input select ${props.value === '' ? 'is-placeholder' : ''}`} {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const opt = typeof o === 'string' ? { value: o, label: o } : { value: o.id ?? o.value, label: o.label ?? o.nome };
          return <option key={opt.value} value={opt.value}>{opt.label}</option>;
        })}
      </select>
      <ChevronDown size={16} className="select-chevron" aria-hidden="true" />
    </div>
  );
}

export function Textarea({ className = '', ...props }) {
  return <textarea className={`input textarea ${className}`} rows={3} {...props} />;
}

/** Lista de caixas de seleção (ex.: trilhas de um workshop ou de um usuário). */
export function CheckGroup({ options, value = [], onChange, disabled }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  return (
    <div className="check-group">
      {options.map((o) => (
        <label key={o.id} className={`check-pill ${value.includes(o.id) ? 'is-on' : ''}`}>
          <input type="checkbox" checked={value.includes(o.id)} onChange={() => toggle(o.id)} disabled={disabled} />
          {o.label}
        </label>
      ))}
    </div>
  );
}
