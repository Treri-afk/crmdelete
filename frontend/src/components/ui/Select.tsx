import { SelectHTMLAttributes, forwardRef } from 'react'

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  error?: string
  options: { value: string; label: string }[]
}

const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, options, className = '', ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-medium text-muted uppercase tracking-wide">{label}</label>
      )}
      <select
        ref={ref}
        className={`
          w-full bg-secondary border border-white/5 rounded-xl px-3 py-2 text-sm text-[#E5E7EB]
          outline-none transition-all duration-150
          focus:border-primary/60 focus:ring-2 focus:ring-primary/10
          disabled:opacity-40 appearance-none cursor-pointer
          ${error ? 'border-danger/50' : ''}
          ${className}
        `}
        {...props}
      >
        {options.map(o => (
          <option key={o.value} value={o.value} className="bg-secondary">
            {o.label}
          </option>
        ))}
      </select>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
)

Select.displayName = 'Select'
export default Select
