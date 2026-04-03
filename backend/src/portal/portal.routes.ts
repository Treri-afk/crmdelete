import { Router, Request, Response, NextFunction } from 'express'
import { PortalService } from './portal.service'

const router = Router()

// ── Rate limiter simple en mémoire ──────────────────────────────────────────
// Limite : 30 requêtes par IP par fenêtre de 60 secondes
const WINDOW_MS  = 60_000
const MAX_REQS   = 30
const rateMap    = new Map<string, { count: number; resetAt: number }>()

// Nettoyage périodique pour éviter les fuites mémoire
setInterval(() => {
  const now = Date.now()
  for (const [key, val] of rateMap) {
    if (now > val.resetAt) rateMap.delete(key)
  }
}, WINDOW_MS * 5)

function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip  = (req.headers['x-forwarded-for'] as string)?.split(',')[0].trim()
           ?? req.socket.remoteAddress
           ?? 'unknown'
  const now = Date.now()
  const entry = rateMap.get(ip)

  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + WINDOW_MS })
    return next()
  }

  if (entry.count >= MAX_REQS) {
    res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000))
    return res.status(429).json({ error: 'Trop de requêtes. Réessayez dans une minute.' })
  }

  entry.count++
  next()
}

// ── Routes ───────────────────────────────────────────────────────────────────
const wrap = (fn: Function) => async (req: Request, res: Response, next: NextFunction) => {
  try { await fn(req, res) } catch (e) { next(e) }
}

// GET /api/portal/:token — public, lecture seule, rate-limitée
router.get('/:token', rateLimiter, wrap(async (req: Request, res: Response) => {
  const { token } = req.params

  // Valide le format du token avant d'interroger la DB (64 hex chars)
  if (!/^[a-f0-9]{64}$/.test(token)) {
    return res.status(404).json({ error: 'Lien invalide ou expiré' })
  }

  const data = await PortalService.getByToken(token)
  res.json(data)
}))

export default router
