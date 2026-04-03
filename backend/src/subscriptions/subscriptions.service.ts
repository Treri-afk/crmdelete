import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'

const intervalMonths: Record<string, number> = {
  MONTHLY: 1, QUARTERLY: 3, BIANNUAL: 6, YEARLY: 12,
}

function addMonths(date: Date, n: number) {
  const d = new Date(date)
  d.setMonth(d.getMonth() + n)
  return d
}

async function nextInvNumber() {
  const count = await prisma.invoice.count()
  return `INV-${String(count + 1).padStart(4, '0')}`
}

export const SubscriptionsService = {
  list: () => prisma.subscription.findMany({
    orderBy: { createdAt: 'desc' },
    include: { client: { select: { id: true, name: true, company: true } }, _count: { select: { invoices: true } } },
  }),

  get: async (id: string) => {
    const s = await prisma.subscription.findUnique({
      where: { id },
      include: { client: true, invoices: { orderBy: { createdAt: 'desc' }, include: { payments: true } } },
    })
    if (!s) throw new AppError(404, 'Subscription not found')
    return s
  },

  create: (data: any) => {
    const startDate = data.startDate ? new Date(data.startDate) : new Date()
    const nextBillingDate = addMonths(startDate, intervalMonths[data.interval] ?? 1)
    return prisma.subscription.create({ data: { ...data, startDate, nextBillingDate } })
  },

  update: async (id: string, data: any) => {
    await SubscriptionsService.get(id)
    return prisma.subscription.update({ where: { id }, data })
  },

  delete: async (id: string) => {
    await SubscriptionsService.get(id)
    return prisma.subscription.delete({ where: { id } })
  },

  generateInvoice: async (id: string, dueDate?: string) => {
    const sub = await SubscriptionsService.get(id)
    if (sub.status !== 'ACTIVE') throw new AppError(400, 'Subscription is not active')

    const invoice = await prisma.invoice.create({
      data: {
        subscriptionId: id,
        number: await nextInvNumber(),
        status: 'DRAFT',
        issueDate: new Date(),
        dueDate: dueDate ? new Date(dueDate) : addMonths(new Date(), 1),
        notes: `Abonnement : ${sub.label}`,
      },
    })

    // Advance next billing date
    await prisma.subscription.update({
      where: { id },
      data: { nextBillingDate: addMonths(sub.nextBillingDate, intervalMonths[sub.interval] ?? 1) },
    })

    return invoice
  },
}
