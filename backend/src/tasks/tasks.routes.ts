import { Router } from 'express'
import { TasksService } from './tasks.service'
import { validate } from '../core/validate'
import { createTaskSchema, updateTaskSchema } from './tasks.schema'

const router = Router()
const wrap = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

router.get('/',      wrap(async (req: any, res: any) => res.json(await TasksService.list(req.query))))
router.get('/:id',   wrap(async (req: any, res: any) => res.json(await TasksService.get(req.params.id))))
router.post('/',     validate(createTaskSchema), wrap(async (req: any, res: any) => res.status(201).json(await TasksService.create(req.body))))
router.patch('/:id', validate(updateTaskSchema), wrap(async (req: any, res: any) => res.json(await TasksService.update(req.params.id, req.body))))
router.delete('/:id',wrap(async (req: any, res: any) => { await TasksService.delete(req.params.id); res.status(204).end() }))

export default router
