'use client'
import { usePathname } from 'next/navigation'

const titles: Record<string, string> = {
  '/': 'Dashboard',
  '/crm': 'Clients',
  '/deals': 'Deals',
  '/quotes': 'Devis',
  '/invoices': 'Factures',
  '/payments': 'Paiements',
  '/subscriptions': 'Abonnements',
  '/settings': 'Mon entreprise',
}

export default function Header() {
  const pathname = usePathname()
  const base = '/' + pathname.split('/')[1]
  const title = titles[base] ?? 'CRM IA'

  return (
    <header className="h-14 border-b border-white/5 flex items-center justify-between px-6 bg-background/80 backdrop-blur-sm sticky top-0 z-20">
      <h1 className="text-sm font-semibold text-[#E5E7EB]">{title}</h1>
      <div className="flex items-center gap-3">
        <button className="relative w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:text-[#E5E7EB] hover:bg-white/5 transition-colors">
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
          </svg>
          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-primary rounded-full" />
        </button>
      </div>
    </header>
  )
}
