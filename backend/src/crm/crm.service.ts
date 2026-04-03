import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'
import { z } from 'zod'
import { createClientSchema, updateClientSchema, createContactSchema, createNoteSchema } from './crm.schema'
import crypto from 'crypto'

const generatePortalToken = () => crypto.randomBytes(32).toString('hex')

export const CrmService = {
  // ── Clients ──────────────────────────────────────────────────────────────
  async listClients() {
    return prisma.client.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { deals: true, contacts: true } } },
    })
  },

  async getClient(id: string) {
    const client = await prisma.client.findUnique({
      where: { id },
      include: { contacts: true, notes: { orderBy: { createdAt: 'desc' } }, deals: true },
    })
    if (!client) throw new AppError(404, 'Client not found')
    return client
  },

  async createClient(data: z.infer<typeof createClientSchema>) {
    return prisma.client.create({
      data: { ...data, email: data.email || null, portalToken: generatePortalToken() },
    })
  },

  async updateClient(id: string, data: z.infer<typeof updateClientSchema>) {
    await CrmService.getClient(id)
    return prisma.client.update({ where: { id }, data: { ...data, email: data.email || null } })
  },

  async deleteClient(id: string) {
    await CrmService.getClient(id)
    return prisma.client.delete({ where: { id } })
  },

  async regeneratePortalToken(id: string) {
    await CrmService.getClient(id)
    return prisma.client.update({
      where: { id },
      data:  { portalToken: generatePortalToken() },
      select: { portalToken: true },
    })
  },

  async generatePortalTokenIfMissing(id: string) {
    const client = await CrmService.getClient(id)
    if (client.portalToken) return { portalToken: client.portalToken }
    return prisma.client.update({
      where: { id },
      data:  { portalToken: generatePortalToken() },
      select: { portalToken: true },
    })
  },

  // ── Contacts ─────────────────────────────────────────────────────────────
  async createContact(clientId: string, data: z.infer<typeof createContactSchema>) {
    await CrmService.getClient(clientId)
    return prisma.contact.create({ data: { ...data, email: data.email || null, clientId } })
  },

  async deleteContact(id: string) {
    return prisma.contact.delete({ where: { id } })
  },

  // ── Notes ─────────────────────────────────────────────────────────────────
  async createNote(clientId: string, data: z.infer<typeof createNoteSchema>) {
    await CrmService.getClient(clientId)
    return prisma.note.create({ data: { ...data, clientId } })
  },

  async deleteNote(id: string) {
    return prisma.note.delete({ where: { id } })
  },
}
