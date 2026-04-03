export interface Settings {
  id: string
  companyName: string
  legalForm: string
  address: string
  zipCode: string
  city: string
  country: string
  siret: string
  apeCode: string
  vatNumber: string
  vatExempt: boolean
  email: string
  phone: string
  website: string
  iban: string
  bic: string
  paymentTerms: string
  penaltyRate: string
  recoveryFee: string
  vatExemptMention: string
  invoiceFooter: string
}

export interface Client {
  id: string
  name: string
  email: string | null
  phone: string | null
  company: string | null
  address: string | null
  zipCode: string | null
  city: string | null
  country: string | null
  siret: string | null
  vatNumber: string | null
  portalToken: string | null
  createdAt: string
  updatedAt: string
  _count?: { deals: number; contacts: number }
}

export interface Contact {
  id: string
  firstName: string
  lastName: string
  email: string | null
  phone: string | null
  role: string | null
  clientId: string
  createdAt: string
}

export interface Note {
  id: string
  content: string
  clientId: string
  createdAt: string
}

export interface ClientDetail extends Client {
  contacts: Contact[]
  notes: Note[]
  deals: Deal[]
}

export type BillingInterval = 'MONTHLY' | 'QUARTERLY' | 'BIANNUAL' | 'YEARLY'
export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED'

export interface Subscription {
  id: string
  clientId: string
  label: string
  description: string | null
  amount: number
  interval: BillingInterval
  status: SubscriptionStatus
  startDate: string
  nextBillingDate: string
  createdAt: string
  client?: Client
  invoices?: Invoice[]
  _count?: { invoices: number }
}

export type DealStatus = 'LEAD' | 'QUALIFIED' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST'
export type QuoteStatus = 'DRAFT' | 'SENT' | 'ACCEPTED' | 'REJECTED'
export type InvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'OVERDUE' | 'CANCELLED'
export type PaymentMethod = 'BANK_TRANSFER' | 'CARD' | 'CASH' | 'CHECK' | 'OTHER'

export interface Deal {
  id: string
  title: string
  value: number
  status: DealStatus
  clientId: string
  createdAt: string
  updatedAt: string
  client?: Client
}

export interface LineItem {
  id: string
  description: string
  detail: string | null
  quantity: number
  unit: string
  unitPrice: number
  discount: number
  quoteId: string
}


export interface Quote {
  id: string
  dealId: string
  number: string
  status: QuoteStatus
  validUntil: string | null
  taxRate: number
  discount: number
  discountType: string
  paymentTerms: string | null
  deliveryTerms: string | null
  notes: string | null
  createdAt: string
  lineItems: LineItem[]
  deal?: Deal
  invoice?: Invoice
}

export interface Invoice {
  id: string
  quoteId: string
  number: string
  status: InvoiceStatus
  issueDate: string
  dueDate: string | null
  notes: string | null
  createdAt: string
  quote?: Quote
  payments?: Payment[]
}

export type ProjectStatus   = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED'
export type ProjectPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export interface Project {
  id:          string
  title:       string
  description: string | null
  status:      ProjectStatus
  priority:    ProjectPriority
  deadline:    string | null
  clientId:    string | null
  createdAt:   string
  updatedAt:   string
  client?:     { id: string; name: string; company: string | null }
  tasks?:      { status: TaskStatus }[]
  _count?:     { tasks: number }
}

export interface ProjectDetail extends Project {
  tasks: Task[]
}

export type TaskStatus   = 'TODO' | 'IN_PROGRESS' | 'DONE'
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'

export interface Task {
  id:          string
  title:       string
  description: string | null
  status:      TaskStatus
  priority:    TaskPriority
  dueDate:     string | null
  clientId:    string | null
  dealId:      string | null
  projectId:   string | null
  createdAt:   string
  updatedAt:   string
  client?:     { id: string; name: string; company: string | null }
  deal?:       { id: string; title: string }
}

export interface Payment {
  id: string
  invoiceId: string
  amount: number
  method: PaymentMethod
  paidAt: string
  reference: string | null
  createdAt: string
  invoice?: Invoice
}
