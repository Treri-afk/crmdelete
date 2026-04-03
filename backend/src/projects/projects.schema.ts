import { z } from 'zod'

export const createProjectSchema = z.object({
  title:       z.string().min(1),
  description: z.string().optional(),
  status:      z.enum(['ACTIVE', 'COMPLETED', 'ARCHIVED']).default('ACTIVE'),
  priority:    z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  deadline:    z.string().datetime().optional().nullable(),
  clientId:    z.string().optional().nullable(),
})

export const updateProjectSchema = createProjectSchema.partial()
