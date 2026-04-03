import { Router } from 'express'
import { DealsService } from './deals.service'
import { validate } from '../core/validate'
import { createDealSchema, updateDealSchema } from './deals.schema'

const router = Router()
const wrap = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

router.get('/',      wrap(async (_: any, res: any) => res.json(await DealsService.list())))
router.get('/:id',   wrap(async (req: any, res: any) => res.json(await DealsService.get(req.params.id))))
router.post('/',     validate(createDealSchema), wrap(async (req: any, res: any) => res.status(201).json(await DealsService.create(req.body))))
router.patch('/:id', validate(updateDealSchema), wrap(async (req: any, res: any) => res.json(await DealsService.update(req.params.id, req.body))))
router.delete('/:id',wrap(async (req: any, res: any) => { await DealsService.delete(req.params.id); res.status(204).end() }))

export default router
