import { BillingInterval, DealStatus, InvoiceStatus, ProjectPriority, ProjectStatus, QuoteStatus, SubscriptionStatus, TaskPriority, TaskStatus } from './types'

type BadgeVariant = 'default' | 'success' | 'danger' | 'warning' | 'info' | 'muted'

export const dealStatusMeta: Record<DealStatus, { label: string; badge: BadgeVariant }> = {
  LEAD:        { label: 'Lead',        badge: 'muted' },
  QUALIFIED:   { label: 'Qualified',   badge: 'info' },
  PROPOSAL:    { label: 'Proposal',    badge: 'default' },
  NEGOTIATION: { label: 'Negotiation', badge: 'warning' },
  WON:         { label: 'Won',         badge: 'success' },
  LOST:        { label: 'Lost',        badge: 'danger' },
}

export const quoteStatusMeta: Record<QuoteStatus, { label: string; badge: BadgeVariant }> = {
  DRAFT:    { label: 'Draft',    badge: 'muted' },
  SENT:     { label: 'Sent',     badge: 'info' },
  ACCEPTED: { label: 'Accepted', badge: 'success' },
  REJECTED: { label: 'Rejected', badge: 'danger' },
}

export const invoiceStatusMeta: Record<InvoiceStatus, { label: string; badge: BadgeVariant }> = {
  DRAFT:     { label: 'Draft',     badge: 'muted' },
  SENT:      { label: 'Sent',      badge: 'info' },
  PAID:      { label: 'Paid',      badge: 'success' },
  OVERDUE:   { label: 'Overdue',   badge: 'danger' },
  CANCELLED: { label: 'Cancelled', badge: 'muted' },
}

export const intervalMeta: Record<BillingInterval, { label: string; months: number }> = {
  MONTHLY:   { label: 'Mensuel',      months: 1 },
  QUARTERLY: { label: 'Trimestriel',  months: 3 },
  BIANNUAL:  { label: 'Semestriel',   months: 6 },
  YEARLY:    { label: 'Annuel',       months: 12 },
}

export const subscriptionStatusMeta: Record<SubscriptionStatus, { label: string; badge: BadgeVariant }> = {
  ACTIVE:    { label: 'Actif',    badge: 'success' },
  PAUSED:    { label: 'Pausé',    badge: 'warning' },
  CANCELLED: { label: 'Annulé',   badge: 'danger' },
}

export const projectStatusMeta: Record<ProjectStatus, { label: string; badge: BadgeVariant }> = {
  ACTIVE:    { label: 'Actif',    badge: 'info' },
  COMPLETED: { label: 'Terminé', badge: 'success' },
  ARCHIVED:  { label: 'Archivé', badge: 'muted' },
}

export const projectPriorityMeta: Record<ProjectPriority, { label: string; badge: BadgeVariant }> = {
  LOW:    { label: 'Basse',   badge: 'muted' },
  MEDIUM: { label: 'Moyenne', badge: 'default' },
  HIGH:   { label: 'Haute',   badge: 'warning' },
  URGENT: { label: 'Urgente', badge: 'danger' },
}

export const taskStatusMeta: Record<TaskStatus, { label: string; badge: BadgeVariant }> = {
  TODO:        { label: 'À faire',     badge: 'muted' },
  IN_PROGRESS: { label: 'En cours',    badge: 'info' },
  DONE:        { label: 'Terminé',     badge: 'success' },
}

export const taskPriorityMeta: Record<TaskPriority, { label: string; badge: BadgeVariant }> = {
  LOW:    { label: 'Basse',   badge: 'muted' },
  MEDIUM: { label: 'Moyenne', badge: 'default' },
  HIGH:   { label: 'Haute',   badge: 'warning' },
  URGENT: { label: 'Urgente', badge: 'danger' },
}

export const fmt = {
  currency: (n: number) => `€${n.toLocaleString('fr-FR', { minimumFractionDigits: 2 })}`,
  date: (s: string) => new Date(s).toLocaleDateString('fr-FR'),
  dateShort: (s: string) => new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
}
