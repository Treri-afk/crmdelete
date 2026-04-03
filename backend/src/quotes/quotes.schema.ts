import { z } from 'zod'

export const lineItemSchema = z.object({
  description: z.string().min(1),
  detail:      z.string().optional(),
  quantity:    z.number().min(0.01).default(1),
  unit:        z.string().default('forfait'),
  unitPrice:   z.number().min(0),
  discount:    z.number().min(0).max(100).default(0),
})

export const createQuoteSchema = z.object({
  dealId:        z.string().min(1),
  validUntil:    z.string().optional(),
  taxRate:       z.number().min(0).max(100).default(0),
  discount:      z.number().min(0).default(0),
  discountType:  z.enum(['percent', 'fixed']).default('percent'),
  paymentTerms:  z.string().optional(),
  deliveryTerms: z.string().optional(),
  notes:         z.string().optional(),
  lineItems:     z.array(lineItemSchema).min(1),
})

export const updateQuoteSchema = z.object({
  status:        z.enum(['DRAFT','SENT','ACCEPTED','REJECTED']).optional(),
  validUntil:    z.string().optional(),
  taxRate:       z.number().min(0).max(100).optional(),
  discount:      z.number().min(0).optional(),
  discountType:  z.enum(['percent', 'fixed']).optional(),
  paymentTerms:  z.string().optional(),
  deliveryTerms: z.string().optional(),
  notes:         z.string().optional(),
  lineItems:     z.array(lineItemSchema).optional(),
})
