import { Router } from 'express'
import { PaymentsService } from './payments.service'
import { validate } from '../core/validate'
import { z } from 'zod'

const router = Router()
const w = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

const createSchema = z.object({
  invoiceId: z.string(),
  amount:    z.number().positive(),
  method:    z.enum(['BANK_TRANSFER','CARD','CASH','CHECK','OTHER']).default('BANK_TRANSFER'),
  paidAt:    z.string().optional(),
  reference: z.string().optional(),
})

router.get('/',       w(async (_: any, res: any) => res.json(await PaymentsService.list())))
router.post('/',      validate(createSchema), w(async (req: any, res: any) => res.status(201).json(await PaymentsService.create(req.body))))
router.delete('/:id', w(async (req: any, res: any) => { await PaymentsService.delete(req.params.id); res.status(204).end() }))

export default router
