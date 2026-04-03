'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { Quote } from '@/lib/types'
import { quoteStatusMeta, fmt } from '@/lib/utils'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'

export default function QuotesPage() {
  const [quotes, setQuotes] = useState<Quote[]>([])
  useEffect(() => { apiFetch<Quote[]>('/api/quotes').then(setQuotes) }, [])

  const total = (q: Quote) => q.lineItems.reduce((s, i) => s + i.quantity * i.unitPrice, 0)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-muted text-sm">{quotes.length} quote{quotes.length !== 1 ? 's' : ''}</p>
        <Link href="/quotes/new">
          <Button>
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>
            New Quote
          </Button>
        </Link>
      </div>

      <Card padding="none">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5">
              {['Number','Deal','Client','Amount','Status','Valid Until',''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {quotes.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted">No quotes yet.</td></tr>
            ) : quotes.map(q => {
              const meta = quoteStatusMeta[q.status]
              return (
                <tr key={q.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02] transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/quotes/${q.id}`} className="font-mono text-xs font-medium text-primary hover:underline">{q.number}</Link>
                  </td>
                  <td className="px-4 py-3 text-[#E5E7EB]">{q.deal?.title ?? '—'}</td>
                  <td className="px-4 py-3 text-muted">{q.deal?.client?.name ?? '—'}</td>
                  <td className="px-4 py-3 font-semibold text-[#E5E7EB]">{fmt.currency(total(q))}</td>
                  <td className="px-4 py-3"><Badge variant={meta.badge}>{meta.label}</Badge></td>
                  <td className="px-4 py-3 text-muted text-xs">{q.validUntil ? fmt.date(q.validUntil) : '—'}</td>
                  <td className="px-4 py-3">
                    <Link href={`/quotes/${q.id}`} className="text-muted hover:text-[#E5E7EB] transition-colors">
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
