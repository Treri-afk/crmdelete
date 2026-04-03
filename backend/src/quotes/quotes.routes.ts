import { Router } from 'express'
import { QuotesService } from './quotes.service'
import { validate } from '../core/validate'
import { createQuoteSchema, updateQuoteSchema } from './quotes.schema'

const router = Router()
const w = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

router.get('/',      w(async (_: any, res: any) => res.json(await QuotesService.list())))
router.get('/:id',   w(async (req: any, res: any) => res.json(await QuotesService.get(req.params.id))))
router.post('/',     validate(createQuoteSchema), w(async (req: any, res: any) => res.status(201).json(await QuotesService.create(req.body))))
router.patch('/:id', validate(updateQuoteSchema), w(async (req: any, res: any) => res.json(await QuotesService.update(req.params.id, req.body))))
router.delete('/:id',w(async (req: any, res: any) => { await QuotesService.delete(req.params.id); res.status(204).end() }))

export default router
