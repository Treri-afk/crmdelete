import { Router } from 'express'
import { InvoicesService } from './invoices.service'
import { z } from 'zod'
import { validate } from '../core/validate'

const router = Router()
const w = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

const createSchema = z.object({ quoteId: z.string(), dueDate: z.string().optional(), notes: z.string().optional() })
const patchSchema  = z.object({ status: z.enum(['DRAFT','SENT','PAID','OVERDUE','CANCELLED']) })

router.get('/',       w(async (_: any, res: any) => res.json(await InvoicesService.list())))
router.get('/:id',    w(async (req: any, res: any) => res.json(await InvoicesService.get(req.params.id))))
router.post('/',      validate(createSchema), w(async (req: any, res: any) => res.status(201).json(await InvoicesService.create(req.body))))
router.patch('/:id',  validate(patchSchema),  w(async (req: any, res: any) => res.json(await InvoicesService.updateStatus(req.params.id, req.body.status))))
router.delete('/:id', w(async (req: any, res: any) => { await InvoicesService.delete(req.params.id); res.status(204).end() }))

export default router
