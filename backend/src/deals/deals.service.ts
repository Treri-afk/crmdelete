import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'
import { z } from 'zod'
import { createDealSchema, updateDealSchema } from './deals.schema'

export const DealsService = {
  list: () => prisma.deal.findMany({
    orderBy: { createdAt: 'desc' },
    include: { client: { select: { id: true, name: true, company: true } } },
  }),

  get: async (id: string) => {
    const deal = await prisma.deal.findUnique({
      where: { id },
      include: { client: true, quote: { include: { lineItems: true } } },
    })
    if (!deal) throw new AppError(404, 'Deal not found')
    return deal
  },

  create: (data: z.infer<typeof createDealSchema>) => prisma.deal.create({ data }),

  update: async (id: string, data: z.infer<typeof updateDealSchema>) => {
    await DealsService.get(id)
    return prisma.deal.update({ where: { id }, data })
  },

  delete: async (id: string) => {
    await DealsService.get(id)
    return prisma.deal.delete({ where: { id } })
  },
}
