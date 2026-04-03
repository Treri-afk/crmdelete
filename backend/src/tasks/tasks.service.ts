import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'
import { z } from 'zod'
import { createTaskSchema, updateTaskSchema } from './tasks.schema'

export const TasksService = {
  list: (filters?: { status?: string; priority?: string; clientId?: string; dealId?: string }) => {
    const where: any = {}
    if (filters?.status)   where.status   = filters.status
    if (filters?.priority) where.priority = filters.priority
    if (filters?.clientId) where.clientId = filters.clientId
    if (filters?.dealId)   where.dealId   = filters.dealId
    return prisma.task.findMany({
      where,
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }, { createdAt: 'desc' }],
      include: {
        client: { select: { id: true, name: true, company: true } },
        deal:   { select: { id: true, title: true } },
      },
    })
  },

  get: async (id: string) => {
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true, company: true } },
        deal:   { select: { id: true, title: true } },
      },
    })
    if (!task) throw new AppError(404, 'Task not found')
    return task
  },

  create: (data: z.infer<typeof createTaskSchema>) => {
    const { dueDate, ...rest } = data
    return prisma.task.create({
      data: {
        ...rest,
        dueDate: dueDate ? new Date(dueDate) : null,
      },
    })
  },

  update: async (id: string, data: z.infer<typeof updateTaskSchema>) => {
    await TasksService.get(id)
    const { dueDate, ...rest } = data
    return prisma.task.update({
      where: { id },
      data: {
        ...rest,
        ...(dueDate !== undefined ? { dueDate: dueDate ? new Date(dueDate) : null } : {}),
      },
    })
  },

  delete: async (id: string) => {
    await TasksService.get(id)
    return prisma.task.delete({ where: { id } })
  },
}
