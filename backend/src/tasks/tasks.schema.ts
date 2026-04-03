import { z } from 'zod'

export const createTaskSchema = z.object({
  title:       z.string().min(1),
  description: z.string().optional(),
  status:      z.enum(['TODO', 'IN_PROGRESS', 'DONE']).default('TODO'),
  priority:    z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
  dueDate:     z.string().datetime().optional().nullable(),
  clientId:    z.string().optional().nullable(),
  dealId:      z.string().optional().nullable(),
  projectId:   z.string().optional().nullable(),
})

export const updateTaskSchema = createTaskSchema.partial()
