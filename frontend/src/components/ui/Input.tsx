import { InputHTMLAttributes, forwardRef } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  icon?: React.ReactNode
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className = '', ...props }, ref) => (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label className="text-xs font-medium text-muted uppercase tracking-wide">{label}</label>
      )}
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">
            {icon}
          </span>
        )}
        <input
          ref={ref}
          className={`
            w-full bg-secondary border rounded-xl px-3 py-2 text-sm text-[#E5E7EB]
            placeholder:text-muted/60 outline-none transition-all duration-150
            border-white/5 focus:border-primary/60 focus:ring-2 focus:ring-primary/10
            disabled:opacity-40
            ${icon ? 'pl-9' : ''}
            ${error ? 'border-danger/50 focus:border-danger/60 focus:ring-danger/10' : ''}
            ${className}
          `}
          {...props}
        />
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  )
)

Input.displayName = 'Input'
export default Input
