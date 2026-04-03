import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'

export const PaymentsService = {
  list: () => prisma.payment.findMany({
    orderBy: { paidAt: 'desc' },
    include: { invoice: { include: { quote: { include: { deal: { include: { client: { select: { id: true, name: true } } } } } } } } },
  }),

  create: async (data: { invoiceId: string; amount: number; method: string; paidAt?: string; reference?: string }) => {
    const inv = await prisma.invoice.findUnique({ where: { id: data.invoiceId }, include: { payments: true, quote: { include: { lineItems: true } }, subscription: true } })
    if (!inv) throw new AppError(404, 'Invoice not found')

    const payment = await prisma.payment.create({ data: { ...data, method: data.method as any, paidAt: data.paidAt ? new Date(data.paidAt) : new Date() } })

    const total = inv.quote
      ? inv.quote.lineItems.reduce((s: number, i: any) => s + i.quantity * i.unitPrice * (1 - i.discount / 100), 0)
      : inv.subscription?.amount ?? 0
    const paid = inv.payments.reduce((s: number, p: any) => s + p.amount, 0) + data.amount
    if (total > 0 && paid >= total) await prisma.invoice.update({ where: { id: data.invoiceId }, data: { status: 'PAID' } })

    return payment
  },

  delete: async (id: string) => prisma.payment.delete({ where: { id } }),
}
