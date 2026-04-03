import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'
import { z } from 'zod'
import { createProjectSchema, updateProjectSchema } from './projects.schema'

export const ProjectsService = {
  list: () => prisma.project.findMany({
    orderBy: [{ priority: 'desc' }, { deadline: 'asc' }, { createdAt: 'desc' }],
    include: {
      client: { select: { id: true, name: true, company: true } },
      _count:  { select: { tasks: true } },
      tasks:   { select: { status: true } },
    },
  }),

  get: async (id: string) => {
    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        client: { select: { id: true, name: true, company: true } },
        tasks: {
          orderBy: [{ status: 'asc' }, { priority: 'desc' }, { dueDate: 'asc' }],
          include: {
            client: { select: { id: true, name: true } },
            deal:   { select: { id: true, title: true } },
          },
        },
      },
    })
    if (!project) throw new AppError(404, 'Project not found')
    return project
  },

  create: (data: z.infer<typeof createProjectSchema>) => {
    const { deadline, ...rest } = data
    return prisma.project.create({
      data: { ...rest, deadline: deadline ? new Date(deadline) : null },
    })
  },

  update: async (id: string, data: z.infer<typeof updateProjectSchema>) => {
    await ProjectsService.get(id)
    const { deadline, ...rest } = data
    return prisma.project.update({
      where: { id },
      data: {
        ...rest,
        ...(deadline !== undefined ? { deadline: deadline ? new Date(deadline) : null } : {}),
      },
    })
  },

  delete: async (id: string) => {
    await ProjectsService.get(id)
    return prisma.project.delete({ where: { id } })
  },
}
