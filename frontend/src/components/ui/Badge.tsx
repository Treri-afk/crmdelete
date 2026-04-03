type BadgeVariant = 'default' | 'success' | 'danger' | 'warning' | 'info' | 'muted'

const styles: Record<BadgeVariant, string> = {
  default: 'bg-primary/10 text-primary border-primary/20',
  success: 'bg-success/10 text-success border-success/20',
  danger:  'bg-danger/10 text-danger border-danger/20',
  warning: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  info:    'bg-sky-500/10 text-sky-400 border-sky-500/20',
  muted:   'bg-white/5 text-muted border-white/10',
}

interface BadgeProps {
  variant?: BadgeVariant
  children: React.ReactNode
  className?: string
}

export default function Badge({ variant = 'default', children, className = '' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${styles[variant]} ${className}`}>
      {children}
    </span>
  )
}
