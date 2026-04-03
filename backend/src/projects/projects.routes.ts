import { Router } from 'express'
import { ProjectsService } from './projects.service'
import { validate } from '../core/validate'
import { createProjectSchema, updateProjectSchema } from './projects.schema'

const router = Router()
const wrap = (fn: Function) => async (req: any, res: any, next: any) => { try { await fn(req, res) } catch(e) { next(e) } }

router.get('/',      wrap(async (_: any, res: any) => res.json(await ProjectsService.list())))
router.get('/:id',   wrap(async (req: any, res: any) => res.json(await ProjectsService.get(req.params.id))))
router.post('/',     validate(createProjectSchema), wrap(async (req: any, res: any) => res.status(201).json(await ProjectsService.create(req.body))))
router.patch('/:id', validate(updateProjectSchema), wrap(async (req: any, res: any) => res.json(await ProjectsService.update(req.params.id, req.body))))
router.delete('/:id',wrap(async (req: any, res: any) => { await ProjectsService.delete(req.params.id); res.status(204).end() }))

export default router
