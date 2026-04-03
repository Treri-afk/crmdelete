'use client'
import { usePathname } from 'next/navigation'
import AppShell from './AppShell'

export default function ConditionalShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (pathname.startsWith('/portal/') || pathname.startsWith('/print/')) {
    return <>{children}</>
  }
  return <AppShell>{children}</AppShell>
}
