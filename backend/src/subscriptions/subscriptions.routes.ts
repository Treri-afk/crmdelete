import { Router } from 'express'
import { SubscriptionsService } from './subscriptions.service'
import { z } from 'zod'
import { validate } from '../core/validate'

const router = Router()
const w = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

const createSchema = z.object({
  clientId:    z.string(),
  label:       z.string().min(1),
  description: z.string().optional(),
  amount:      z.number().positive(),
  interval:    z.enum(['MONTHLY','QUARTERLY','BIANNUAL','YEARLY']).default('MONTHLY'),
  startDate:   z.string().optional(),
})

router.get('/',                    w(async (_: any, res: any) => res.json(await SubscriptionsService.list())))
router.get('/:id',                 w(async (req: any, res: any) => res.json(await SubscriptionsService.get(req.params.id))))
router.post('/',                   validate(createSchema), w(async (req: any, res: any) => res.status(201).json(await SubscriptionsService.create(req.body))))
router.patch('/:id',               w(async (req: any, res: any) => res.json(await SubscriptionsService.update(req.params.id, req.body))))
router.delete('/:id',              w(async (req: any, res: any) => { await SubscriptionsService.delete(req.params.id); res.status(204).end() }))
router.post('/:id/generate',       w(async (req: any, res: any) => res.status(201).json(await SubscriptionsService.generateInvoice(req.params.id, req.body.dueDate))))

export default router
