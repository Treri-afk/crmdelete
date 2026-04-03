import { z } from 'zod'

export const createClientSchema = z.object({
  name:    z.string().min(1),
  email:   z.string().email().optional().or(z.literal('')),
  phone:   z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
})

export const updateClientSchema = createClientSchema.partial()

export const createContactSchema = z.object({
  firstName: z.string().min(1),
  lastName:  z.string().min(1),
  email:     z.string().email().optional().or(z.literal('')),
  phone:     z.string().optional(),
  role:      z.string().optional(),
})

export const createNoteSchema = z.object({
  content: z.string().min(1),
})
