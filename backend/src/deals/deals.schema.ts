import { z } from 'zod'

export const createDealSchema = z.object({
  title:    z.string().min(1),
  value:    z.number().min(0).default(0),
  status:   z.enum(['LEAD','QUALIFIED','PROPOSAL','NEGOTIATION','WON','LOST']).default('LEAD'),
  clientId: z.string().min(1),
})

export const updateDealSchema = createDealSchema.omit({ clientId: true }).partial()
