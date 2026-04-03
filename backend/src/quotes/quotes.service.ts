import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'
import { z } from 'zod'
import { createQuoteSchema, updateQuoteSchema } from './quotes.schema'

async function nextNumber() {
  const count = await prisma.quote.count()
  return `QT-${String(count + 1).padStart(4, '0')}`
}

export const QuotesService = {
  list: () => prisma.quote.findMany({
    orderBy: { createdAt: 'desc' },
    include: { deal: { include: { client: { select: { id: true, name: true } } } }, lineItems: true },
  }),

  get: async (id: string) => {
    const q = await prisma.quote.findUnique({
      where: { id },
      include: { deal: { include: { client: true } }, lineItems: true, invoice: true },
    })
    if (!q) throw new AppError(404, 'Quote not found')
    return q
  },

  create: async (data: z.infer<typeof createQuoteSchema>) => {
    const deal = await prisma.deal.findUnique({ where: { id: data.dealId }, include: { quote: true } })
    if (!deal) throw new AppError(404, 'Deal not found')
    if (deal.quote) throw new AppError(409, 'Deal already has a quote')

    const { lineItems, ...rest } = data
    return prisma.quote.create({
      data: {
        ...rest,
        number: await nextNumber(),
        lineItems: { create: lineItems },
      },
      include: { lineItems: true },
    })
  },

  update: async (id: string, data: z.infer<typeof updateQuoteSchema>) => {
    await QuotesService.get(id)
    const { lineItems, ...rest } = data
    return prisma.$transaction(async tx => {
      if (lineItems) await tx.lineItem.deleteMany({ where: { quoteId: id } })
      return tx.quote.update({
        where: { id },
        data: {
          ...rest,
          ...(lineItems ? { lineItems: { create: lineItems } } : {}),
        },
        include: { lineItems: true },
      })
    })
  },

  delete: async (id: string) => {
    await QuotesService.get(id)
    return prisma.quote.delete({ where: { id } })
  },
}
