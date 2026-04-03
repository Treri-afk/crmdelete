import { Router } from 'express'
import { CrmService } from './crm.service'
import { validate } from '../core/validate'
import { createClientSchema, updateClientSchema, createContactSchema, createNoteSchema } from './crm.schema'

const router = Router()

router.get('/',           async (_, res, next) => { try { res.json(await CrmService.listClients()) } catch(e) { next(e) } })
router.get('/:id',        async (req, res, next) => { try { res.json(await CrmService.getClient(req.params.id)) } catch(e) { next(e) } })
router.post('/',          validate(createClientSchema), async (req, res, next) => { try { res.status(201).json(await CrmService.createClient(req.body)) } catch(e) { next(e) } })
router.patch('/:id',      validate(updateClientSchema), async (req, res, next) => { try { res.json(await CrmService.updateClient(req.params.id, req.body)) } catch(e) { next(e) } })
router.delete('/:id',     async (req, res, next) => { try { await CrmService.deleteClient(req.params.id); res.status(204).end() } catch(e) { next(e) } })

router.post('/:id/contacts', validate(createContactSchema), async (req, res, next) => { try { res.status(201).json(await CrmService.createContact(req.params.id, req.body)) } catch(e) { next(e) } })
router.delete('/contacts/:id', async (req, res, next) => { try { await CrmService.deleteContact(req.params.id); res.status(204).end() } catch(e) { next(e) } })

router.post('/:id/notes', validate(createNoteSchema), async (req, res, next) => { try { res.status(201).json(await CrmService.createNote(req.params.id, req.body)) } catch(e) { next(e) } })
router.delete('/notes/:id', async (req, res, next) => { try { await CrmService.deleteNote(req.params.id); res.status(204).end() } catch(e) { next(e) } })

// ── Portail client ─────────────────────────────────────────────────────────
// Génère le token s'il n'existe pas encore (clients créés avant la feature)
router.post('/:id/portal/generate',    async (req, res, next) => { try { res.json(await CrmService.generatePortalTokenIfMissing(req.params.id)) } catch(e) { next(e) } })
// Régénère un nouveau token (invalide l'ancien lien immédiatement)
router.post('/:id/portal/regenerate',  async (req, res, next) => { try { res.json(await CrmService.regeneratePortalToken(req.params.id)) } catch(e) { next(e) } })

export default router
