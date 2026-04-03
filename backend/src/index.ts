import express from 'express'
import cors from 'cors'
import { errorHandler }   from './core/errors'
import crmRoutes          from './crm/crm.routes'
import dealsRoutes        from './deals/deals.routes'
import quotesRoutes       from './quotes/quotes.routes'
import invoicesRoutes     from './invoices/invoices.routes'
import paymentsRoutes     from './payments/payments.routes'
import dashboardRoutes    from './dashboard/dashboard.routes'
import settingsRoutes       from './settings/settings.routes'
import subscriptionsRoutes  from './subscriptions/subscriptions.routes'
import tasksRoutes           from './tasks/tasks.routes'
import projectsRoutes        from './projects/projects.routes'
import portalRoutes          from './portal/portal.routes'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_, res) => res.json({ status: 'ok' }))
app.use('/api/clients',   crmRoutes)
app.use('/api/deals',     dealsRoutes)
app.use('/api/quotes',    quotesRoutes)
app.use('/api/invoices',  invoicesRoutes)
app.use('/api/payments',  paymentsRoutes)
app.use('/api/dashboard', dashboardRoutes)
app.use('/api/settings',       settingsRoutes)
app.use('/api/subscriptions',  subscriptionsRoutes)
app.use('/api/tasks',          tasksRoutes)
app.use('/api/projects',       projectsRoutes)
app.use('/api/portal',         portalRoutes)
app.use(errorHandler)

app.listen(process.env.PORT || 3001, () => console.log('Backend ready'))
export default app
