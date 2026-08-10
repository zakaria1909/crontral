interface FieldProps {
  label: string;
  type?: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  required?: boolean;
}

export default function FormField({
  label,
  type = 'text',
  name,
  value,
  onChange,
  placeholder,
  error,
  required = true,
}: FieldProps) {
  return (
    <div className="mb-4">
      <label htmlFor={name} className="mb-1.5 block font-body text-xs font-medium text-muted">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded border bg-panel2 px-3 py-2.5 font-body text-sm text-ink placeholder:text-muted/60 focus:border-teal ${
          error ? 'border-danger' : 'border-border'
        }`}
      />
      {error && <p className="mt-1 font-body text-xs text-danger">{error}</p>}
    </div>
  );
}
