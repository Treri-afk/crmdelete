import { Router } from 'express'
import { prisma } from '../core/prisma'

const router = Router()
const w = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

router.get('/', w(async (_: any, res: any) => {
  const s = await prisma.settings.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton' },
  })
  res.json(s)
}))

router.put('/', w(async (req: any, res: any) => {
  const s = await prisma.settings.upsert({
    where: { id: 'singleton' },
    update: req.body,
    create: { id: 'singleton', ...req.body },
  })
  res.json(s)
}))

export default router
