import { Router } from 'express'
import { prisma } from '../core/prisma'

const router = Router()

router.get('/stats', async (_, res, next) => {
  try {
    const now   = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1)

    const [clients, deals, invoices, payments, activeSubs] = await Promise.all([
      prisma.client.count(),
      prisma.deal.groupBy({ by: ['status'], _count: true, _sum: { value: true } }),
      prisma.invoice.findMany({ include: { quote: { include: { lineItems: true } }, subscription: true, payments: true } }),
      prisma.payment.findMany({ where: { paidAt: { gte: start } } }),
      prisma.subscription.findMany({ where: { status: 'ACTIVE' } }),
    ])
    const intervalMonths: Record<string, number> = { MONTHLY: 1, QUARTERLY: 3, BIANNUAL: 6, YEARLY: 12 }
    const mrr = activeSubs.reduce((s, sub) => s + sub.amount / (intervalMonths[sub.interval] ?? 1), 0)

    const totalRevenue  = payments.reduce((s, p) => s + p.amount, 0)
    const allRevenue    = await prisma.payment.aggregate({ _sum: { amount: true } })

    const unpaid = invoices
      .filter(i => i.status !== 'PAID' && i.status !== 'CANCELLED')
      .map(i => {
        const total = i.quote
          ? i.quote.lineItems.reduce((s, l) => s + l.quantity * l.unitPrice * (1 - l.discount / 100), 0)
          : (i.subscription?.amount ?? 0)
        const paid = i.payments.reduce((s, p) => s + p.amount, 0)
        return total - paid
      })
      .filter(b => b > 0)

    const pipeline = deals.map(d => ({
      status: d.status,
      count:  d._count,
      value:  d._sum.value ?? 0,
    }))

    const recentPayments = await prisma.payment.findMany({
      take: 5, orderBy: { paidAt: 'desc' },
      include: { invoice: { include: { quote: { include: { deal: { include: { client: { select: { name: true } } } } } } } } },
    })

    res.json({
      clients,
      monthlyRevenue:  totalRevenue,
      totalRevenue:    allRevenue._sum.amount ?? 0,
      unpaidCount:     unpaid.length,
      unpaidAmount:    unpaid.reduce((s, b) => s + b, 0),
      mrr,
      activeSubscriptions: activeSubs.length,
      pipeline,
      recentPayments,
    })
  } catch(e) { next(e) }
})

export default router
