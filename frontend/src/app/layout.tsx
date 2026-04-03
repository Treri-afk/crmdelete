import type { Metadata } from 'next'
import ConditionalShell from '@/components/layout/ConditionalShell'
import './globals.css'

export const metadata: Metadata = {
  title: 'CRM IA',
  description: 'Mini ERP — CRM, Deals, Quotes, Invoices',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <ConditionalShell>{children}</ConditionalShell>
      </body>
    </html>
  )
}
