import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'

async function nextNumber() {
  const count = await prisma.invoice.count()
  return `INV-${String(count + 1).padStart(4, '0')}`
}

export const InvoicesService = {
  list: () => prisma.invoice.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      quote: { include: { lineItems: true, deal: { include: { client: { select: { id: true, name: true } } } } } },
      subscription: { include: { client: { select: { id: true, name: true, company: true } } } },
      payments: true,
    },
  }),

  get: async (id: string) => {
    const inv = await prisma.invoice.findUnique({
      where: { id },
      include: { quote: { include: { lineItems: true, deal: { include: { client: true } } } }, payments: true },
    })
    if (!inv) throw new AppError(404, 'Invoice not found')
    return inv
  },

  create: async ({ quoteId, dueDate, notes }: { quoteId: string; dueDate?: string; notes?: string }) => {
    const quote = await prisma.quote.findUnique({ where: { id: quoteId }, include: { invoice: true } })
    if (!quote) throw new AppError(404, 'Quote not found')
    if (quote.invoice) throw new AppError(409, 'Invoice already exists for this quote')
    return prisma.invoice.create({
      data: { quoteId, number: await nextNumber(), issueDate: new Date(), dueDate: dueDate ? new Date(dueDate) : null, notes },
    })
  },

  updateStatus: async (id: string, status: string) => {
    await InvoicesService.get(id)
    return prisma.invoice.update({ where: { id }, data: { status: status as any } })
  },

  delete: async (id: string) => {
    await InvoicesService.get(id)
    return prisma.invoice.delete({ where: { id } })
  },
}
