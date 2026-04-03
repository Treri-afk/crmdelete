import { PrismaClient } from '@prisma/client'
import crypto from 'crypto'

const prisma = new PrismaClient()
const token  = () => crypto.randomBytes(32).toString('hex')

// Dates relatives à aujourd'hui
const d = (offsetDays: number) => {
  const dt = new Date()
  dt.setDate(dt.getDate() + offsetDays)
  dt.setHours(12, 0, 0, 0)
  return dt
}

async function main() {
  // ── Nettoyage ─────────────────────────────────────────────────────────────
  await prisma.payment.deleteMany()
  await prisma.invoice.deleteMany()
  await prisma.lineItem.deleteMany()
  await prisma.quote.deleteMany()
  await prisma.task.deleteMany()
  await prisma.project.deleteMany()
  await prisma.deal.deleteMany()
  await prisma.subscription.deleteMany()
  await prisma.note.deleteMany()
  await prisma.contact.deleteMany()
  await prisma.client.deleteMany()
  await prisma.settings.deleteMany()

  console.log('✓ Base nettoyée')

  // ── Settings ──────────────────────────────────────────────────────────────
  await prisma.settings.create({ data: {
    id:               'singleton',
    companyName:      'Dupont Dev',
    legalForm:        'Auto-entrepreneur',
    address:          '12 rue de la Paix',
    zipCode:          '75001',
    city:             'Paris',
    country:          'France',
    siret:            '123 456 789 00012',
    apeCode:          '6201Z',
    vatNumber:        '',
    vatExempt:        true,
    vatExemptMention: 'TVA non applicable, art. 293 B du CGI',
    email:            'contact@dupontdev.fr',
    phone:            '+33 6 12 34 56 78',
    website:          'https://dupontdev.fr',
    iban:             'FR76 3000 4000 0100 0000 0000 123',
    bic:              'BNPAFRPP',
    paymentTerms:     'Paiement à 30 jours à compter de la date de facture',
    penaltyRate:      "taux d'intérêt légal en vigueur",
    recoveryFee:      '40',
    invoiceFooter:    'Merci pour votre confiance.',
  }})

  // ── Clients ───────────────────────────────────────────────────────────────
  const acme = await prisma.client.create({ data: {
    name: 'Martin Sophie', company: 'Acme Solutions',
    email: 'sophie.martin@acme.fr', phone: '+33 1 40 00 00 01',
    address: '45 avenue des Champs-Élysées', zipCode: '75008', city: 'Paris', country: 'France',
    siret: '987 654 321 00045',
    portalToken: token(),
  }})

  const nova = await prisma.client.create({ data: {
    name: 'Leclerc Thomas', company: 'Nova Agency',
    email: 'thomas@nova-agency.com', phone: '+33 6 98 76 54 32',
    address: '8 rue de la République', zipCode: '69001', city: 'Lyon', country: 'France',
    portalToken: token(),
  }})

  const pixel = await prisma.client.create({ data: {
    name: 'Moreau Julie', company: 'Pixel Studio',
    email: 'julie.moreau@pixel.studio', phone: '+33 6 11 22 33 44',
    address: '22 cours Julien', zipCode: '13006', city: 'Marseille', country: 'France',
    portalToken: token(),
  }})

  const zenith = await prisma.client.create({ data: {
    name: 'Dubois Kevin', company: 'Zénith Conseil',
    email: 'kdubois@zenith-conseil.fr', phone: '+33 6 55 44 33 22',
    address: '3 allée des Roses', zipCode: '31000', city: 'Toulouse', country: 'France',
    portalToken: token(),
  }})

  console.log('✓ Clients créés')

  // ── Contacts ──────────────────────────────────────────────────────────────
  await prisma.contact.createMany({ data: [
    { firstName: 'Sophie',  lastName: 'Martin',  role: 'CEO',        email: 'sophie.martin@acme.fr',    phone: '+33 1 40 00 00 01', clientId: acme.id },
    { firstName: 'Paul',    lastName: 'Bernard', role: 'CTO',        email: 'paul.bernard@acme.fr',      phone: '+33 1 40 00 00 02', clientId: acme.id },
    { firstName: 'Thomas',  lastName: 'Leclerc', role: 'Directeur',  email: 'thomas@nova-agency.com',    phone: '+33 6 98 76 54 32', clientId: nova.id },
    { firstName: 'Camille', lastName: 'Roy',     role: 'Chef de projet', email: 'c.roy@nova-agency.com', phone: '+33 6 00 11 22 33', clientId: nova.id },
    { firstName: 'Julie',   lastName: 'Moreau',  role: 'Designer',   email: 'julie.moreau@pixel.studio', phone: '+33 6 11 22 33 44', clientId: pixel.id },
    { firstName: 'Kevin',   lastName: 'Dubois',  role: 'Gérant',     email: 'kdubois@zenith-conseil.fr', phone: '+33 6 55 44 33 22', clientId: zenith.id },
  ]})

  // ── Notes ─────────────────────────────────────────────────────────────────
  await prisma.note.createMany({ data: [
    { content: 'Très bon contact, réactif. Préfère les échanges par email.', clientId: acme.id },
    { content: 'Projet urgent pour Q2. Budget confirmé à 15k€.', clientId: acme.id },
    { content: 'En attente de validation du brief côté design.', clientId: nova.id },
    { content: 'Souhaite intégration Stripe + tableau de bord analytics.', clientId: pixel.id },
    { content: 'Nouveau client — rencontre salon du numérique Toulouse. Potentiel long terme.', clientId: zenith.id },
  ]})

  // ── Deals ─────────────────────────────────────────────────────────────────
  const deal1 = await prisma.deal.create({ data: { title: 'Refonte site web + CMS',          value: 8500,  status: 'WON',         clientId: acme.id   }})
  const deal2 = await prisma.deal.create({ data: { title: 'Application mobile React Native',  value: 14000, status: 'NEGOTIATION',  clientId: acme.id   }})
  const deal3 = await prisma.deal.create({ data: { title: 'Identité visuelle & landing page', value: 3200,  status: 'WON',         clientId: nova.id   }})
  const deal4 = await prisma.deal.create({ data: { title: 'Dashboard analytics SaaS',        value: 6800,  status: 'PROPOSAL',    clientId: pixel.id  }})
  const deal5 = await prisma.deal.create({ data: { title: 'Intégration API Stripe',           value: 1800,  status: 'QUALIFIED',   clientId: nova.id   }})
  const deal6 = await prisma.deal.create({ data: { title: 'Audit SEO & stratégie contenu',   value: 2400,  status: 'LEAD',        clientId: zenith.id }})
  const deal7 = await prisma.deal.create({ data: { title: 'Maintenance & support mensuel',    value: 600,   status: 'LEAD',        clientId: pixel.id  }})

  console.log('✓ Deals créés')

  // ── Quotes ────────────────────────────────────────────────────────────────
  const q1 = await prisma.quote.create({ data: {
    dealId: deal1.id, number: 'QT-0001', status: 'ACCEPTED',
    validUntil: d(0), taxRate: 0, discount: 0, discountType: 'percent',
    paymentTerms: 'Paiement à 30 jours à compter de la date de facture',
    deliveryTerms: '6 semaines après validation du devis',
    notes: 'Inclut hébergement 1 an offert.',
    lineItems: { create: [
      { description: 'Audit & cadrage',       detail: "Analyse de l'existant, benchmark, wireframes", quantity: 1, unit: 'forfait', unitPrice: 1200, discount: 0 },
      { description: 'Design UI/UX',          detail: 'Maquettes desktop + mobile (Figma)',            quantity: 1, unit: 'forfait', unitPrice: 2200, discount: 0 },
      { description: 'Développement Next.js', detail: 'Intégration, CMS headless, SEO',                quantity: 1, unit: 'forfait', unitPrice: 4200, discount: 0 },
      { description: 'Mise en ligne & formation',                                                        quantity: 1, unit: 'forfait', unitPrice: 900,  discount: 0 },
    ]},
  }})

  const q2 = await prisma.quote.create({ data: {
    dealId: deal3.id, number: 'QT-0002', status: 'ACCEPTED',
    taxRate: 0, discount: 5, discountType: 'percent',
    paymentTerms: '50% à la commande, 50% à la livraison',
    deliveryTerms: '3 semaines',
    lineItems: { create: [
      { description: 'Charte graphique', detail: 'Logo, typographie, palette couleurs', quantity: 1, unit: 'forfait', unitPrice: 1400, discount: 0 },
      { description: 'Landing page',     detail: 'Design + intégration HTML/CSS/JS',   quantity: 1, unit: 'forfait', unitPrice: 1800, discount: 0 },
    ]},
  }})

  const q3 = await prisma.quote.create({ data: {
    dealId: deal4.id, number: 'QT-0003', status: 'SENT',
    validUntil: d(18), taxRate: 0, discount: 0, discountType: 'percent',
    paymentTerms: 'Paiement à 30 jours',
    lineItems: { create: [
      { description: 'Architecture technique',       quantity: 3,  unit: 'jours', unitPrice: 600, discount: 0 },
      { description: 'Développement backend Node.js',quantity: 8,  unit: 'jours', unitPrice: 600, discount: 0 },
      { description: 'Dashboard React + charts',     quantity: 6,  unit: 'jours', unitPrice: 600, discount: 0 },
      { description: 'Tests & déploiement',          quantity: 2,  unit: 'jours', unitPrice: 600, discount: 0 },
    ]},
  }})

  const q4 = await prisma.quote.create({ data: {
    dealId: deal2.id, number: 'QT-0004', status: 'DRAFT',
    taxRate: 0, discount: 0, discountType: 'percent',
    paymentTerms: '40% à la commande, 30% mi-projet, 30% livraison',
    lineItems: { create: [
      { description: 'UX Research & wireframes', quantity: 5, unit: 'jours', unitPrice: 700, discount: 0 },
      { description: 'Développement React Native iOS+Android', quantity: 15, unit: 'jours', unitPrice: 700, discount: 0 },
      { description: 'API backend Node.js', quantity: 5, unit: 'jours', unitPrice: 700, discount: 0 },
      { description: 'Tests, publication stores', quantity: 3, unit: 'jours', unitPrice: 700, discount: 0 },
    ]},
  }})

  console.log('✓ Devis créés')

  // ── Invoices ──────────────────────────────────────────────────────────────
  const inv1 = await prisma.invoice.create({ data: {
    quoteId: q1.id, number: 'INV-0001', status: 'PAID',
    issueDate: d(-60), dueDate: d(-30),
    notes: 'Merci pour votre confiance.',
  }})

  const inv2 = await prisma.invoice.create({ data: {
    quoteId: q2.id, number: 'INV-0002', status: 'OVERDUE',
    issueDate: d(-45), dueDate: d(-15),
  }})

  console.log('✓ Factures créées')

  // ── Payments ──────────────────────────────────────────────────────────────
  await prisma.payment.createMany({ data: [
    { invoiceId: inv1.id, amount: 4250, method: 'BANK_TRANSFER', paidAt: d(-55), reference: 'VRT-2026-001' },
    { invoiceId: inv1.id, amount: 4250, method: 'BANK_TRANSFER', paidAt: d(-32), reference: 'VRT-2026-002' },
    { invoiceId: inv2.id, amount: 1596, method: 'BANK_TRANSFER', paidAt: d(-20), reference: 'VRT-2026-003' },
  ]})

  console.log('✓ Paiements créés')

  // ── Subscriptions ─────────────────────────────────────────────────────────
  const sub1 = await prisma.subscription.create({ data: {
    clientId: acme.id, label: 'Maintenance site vitrine',
    description: 'Mises à jour, sauvegardes, monitoring uptime',
    amount: 150, interval: 'MONTHLY', status: 'ACTIVE',
    startDate: d(-90), nextBillingDate: d(5),
  }})

  const sub2 = await prisma.subscription.create({ data: {
    clientId: nova.id, label: 'Support & évolutions mensuelles',
    description: 'Pack 4h/mois de développement, corrections, petites évolutions',
    amount: 480, interval: 'MONTHLY', status: 'ACTIVE',
    startDate: d(-60), nextBillingDate: d(12),
  }})

  await prisma.subscription.create({ data: {
    clientId: pixel.id, label: 'Hébergement & infra',
    description: 'VPS dédié, SSL, backups, monitoring',
    amount: 360, interval: 'QUARTERLY', status: 'ACTIVE',
    startDate: d(-90), nextBillingDate: d(85),
  }})

  await prisma.subscription.create({ data: {
    clientId: acme.id, label: 'Licence logiciel annuelle',
    description: 'Accès plateforme SaaS + mises à jour + support premium',
    amount: 1200, interval: 'YEARLY', status: 'ACTIVE',
    startDate: d(-30), nextBillingDate: d(335),
  }})

  await prisma.subscription.create({ data: {
    clientId: pixel.id, label: 'SEO & reporting mensuel',
    description: 'Rapport de positionnement, optimisations on-page, suivi Analytics',
    amount: 250, interval: 'MONTHLY', status: 'PAUSED',
    startDate: d(-180), nextBillingDate: d(30),
  }})

  // Factures d'abonnements
  const subInv1 = await prisma.invoice.create({ data: {
    subscriptionId: sub1.id, number: 'INV-0003', status: 'PAID',
    issueDate: d(-60), dueDate: d(-30),
    notes: 'Abonnement : Maintenance site vitrine — Février 2026',
  }})
  await prisma.payment.create({ data: {
    invoiceId: subInv1.id, amount: 150, method: 'BANK_TRANSFER', paidAt: d(-55), reference: 'VRT-2026-004',
  }})

  const subInv2 = await prisma.invoice.create({ data: {
    subscriptionId: sub1.id, number: 'INV-0004', status: 'PAID',
    issueDate: d(-30), dueDate: d(0),
    notes: 'Abonnement : Maintenance site vitrine — Mars 2026',
  }})
  await prisma.payment.create({ data: {
    invoiceId: subInv2.id, amount: 150, method: 'BANK_TRANSFER', paidAt: d(-25), reference: 'VRT-2026-005',
  }})

  await prisma.invoice.create({ data: {
    subscriptionId: sub2.id, number: 'INV-0005', status: 'SENT',
    issueDate: d(-5), dueDate: d(25),
    notes: 'Abonnement : Support & évolutions — Avril 2026',
  }})

  console.log('✓ Abonnements créés')

  // ── Projects ──────────────────────────────────────────────────────────────
  const proj1 = await prisma.project.create({ data: {
    title:       'Refonte site Acme Solutions',
    description: 'Refonte complète du site vitrine avec CMS headless',
    status:      'ACTIVE',
    priority:    'URGENT',
    deadline:    d(3),
    clientId:    acme.id,
  }})

  const proj2 = await prisma.project.create({ data: {
    title:       'Dashboard analytics Pixel Studio',
    description: 'Tableau de bord SaaS avec graphiques temps réel',
    status:      'ACTIVE',
    priority:    'HIGH',
    deadline:    d(21),
    clientId:    pixel.id,
  }})

  const proj3 = await prisma.project.create({ data: {
    title:       'Identité visuelle Nova Agency',
    description: 'Charte graphique, logo et landing page',
    status:      'COMPLETED',
    priority:    'MEDIUM',
    deadline:    d(-10),
    clientId:    nova.id,
  }})

  const proj4 = await prisma.project.create({ data: {
    title:       'App mobile React Native Acme',
    description: 'Application iOS/Android de gestion interne',
    status:      'ACTIVE',
    priority:    'HIGH',
    deadline:    d(45),
    clientId:    acme.id,
  }})

  console.log('✓ Projets créés')

  // ── Tasks ─────────────────────────────────────────────────────────────────

  // — Projet 1 : Refonte Acme — URGENT (deadline J+3)
  await prisma.task.createMany({ data: [
    { title: 'Livrer les maquettes Figma finales',   status: 'DONE',        priority: 'URGENT', projectId: proj1.id, clientId: acme.id, dueDate: d(-1) },
    { title: 'Intégration page d\'accueil',          status: 'DONE',        priority: 'URGENT', projectId: proj1.id, clientId: acme.id, dueDate: d(1) },
    { title: 'Intégration pages intérieures',        status: 'IN_PROGRESS', priority: 'URGENT', projectId: proj1.id, clientId: acme.id, dueDate: d(2) },
    { title: 'Connexion CMS headless',               status: 'IN_PROGRESS', priority: 'HIGH',   projectId: proj1.id, clientId: acme.id, dueDate: d(3) },
    { title: 'Tests cross-browser + mobile',         status: 'TODO',        priority: 'URGENT', projectId: proj1.id, clientId: acme.id, dueDate: d(3) },
    { title: 'Mise en ligne + DNS',                  status: 'TODO',        priority: 'URGENT', projectId: proj1.id, clientId: acme.id, dueDate: d(3) },
    { title: 'Formation client au CMS',              status: 'TODO',        priority: 'MEDIUM', projectId: proj1.id, clientId: acme.id, dueDate: d(4) },
  ]})

  // — Projet 2 : Dashboard Pixel — HIGH (deadline J+21)
  await prisma.task.createMany({ data: [
    { title: 'Architecture base de données',         status: 'DONE',        priority: 'HIGH',   projectId: proj2.id, clientId: pixel.id, dueDate: d(-14) },
    { title: 'API REST Node.js (endpoints)',         status: 'DONE',        priority: 'HIGH',   projectId: proj2.id, clientId: pixel.id, dueDate: d(-7) },
    { title: 'Composants graphiques React',          status: 'IN_PROGRESS', priority: 'HIGH',   projectId: proj2.id, clientId: pixel.id, dueDate: d(7) },
    { title: 'Intégration WebSocket temps réel',     status: 'TODO',        priority: 'HIGH',   projectId: proj2.id, clientId: pixel.id, dueDate: d(14) },
    { title: 'Authentification JWT',                 status: 'TODO',        priority: 'MEDIUM', projectId: proj2.id, clientId: pixel.id, dueDate: d(14) },
    { title: 'Tests & recette client',               status: 'TODO',        priority: 'HIGH',   projectId: proj2.id, clientId: pixel.id, dueDate: d(19) },
    { title: 'Déploiement production',               status: 'TODO',        priority: 'URGENT', projectId: proj2.id, clientId: pixel.id, dueDate: d(21) },
  ]})

  // — Projet 3 : Identité Nova — COMPLETED
  await prisma.task.createMany({ data: [
    { title: 'Brief créatif & moodboard',            status: 'DONE', priority: 'MEDIUM', projectId: proj3.id, clientId: nova.id, dueDate: d(-40) },
    { title: 'Proposition logo (3 pistes)',          status: 'DONE', priority: 'HIGH',   projectId: proj3.id, clientId: nova.id, dueDate: d(-30) },
    { title: 'Charte graphique complète',            status: 'DONE', priority: 'HIGH',   projectId: proj3.id, clientId: nova.id, dueDate: d(-20) },
    { title: 'Intégration landing page',             status: 'DONE', priority: 'HIGH',   projectId: proj3.id, clientId: nova.id, dueDate: d(-12) },
    { title: 'Livraison fichiers sources',           status: 'DONE', priority: 'MEDIUM', projectId: proj3.id, clientId: nova.id, dueDate: d(-10) },
  ]})

  // — Projet 4 : App mobile Acme — HIGH (deadline J+45)
  await prisma.task.createMany({ data: [
    { title: 'Kickoff & spécifications techniques',  status: 'DONE',        priority: 'HIGH',   projectId: proj4.id, clientId: acme.id, dueDate: d(-7) },
    { title: 'Wireframes UX (Figma)',                status: 'IN_PROGRESS', priority: 'HIGH',   projectId: proj4.id, clientId: acme.id, dueDate: d(10) },
    { title: 'Setup environnement React Native',     status: 'TODO',        priority: 'MEDIUM', projectId: proj4.id, clientId: acme.id, dueDate: d(14) },
    { title: 'Développement module authentification',status: 'TODO',        priority: 'HIGH',   projectId: proj4.id, clientId: acme.id, dueDate: d(21) },
    { title: 'Développement module principal',       status: 'TODO',        priority: 'HIGH',   projectId: proj4.id, clientId: acme.id, dueDate: d(35) },
    { title: 'Tests iOS & Android',                  status: 'TODO',        priority: 'HIGH',   projectId: proj4.id, clientId: acme.id, dueDate: d(42) },
    { title: 'Publication App Store & Play Store',   status: 'TODO',        priority: 'MEDIUM', projectId: proj4.id, clientId: acme.id, dueDate: d(45) },
  ]})

  // — Tâches standalone (sans projet)
  await prisma.task.createMany({ data: [
    // Urgentes
    { title: 'Envoyer facture INV-0005 à Nova Agency',   status: 'TODO', priority: 'URGENT', clientId: nova.id,   dueDate: d(1),  description: 'Relance paiement abonnement avril' },
    { title: 'Relancer Pixel Studio pour devis QT-0003', status: 'TODO', priority: 'HIGH',   clientId: pixel.id,  dueDate: d(2),  description: 'Devis envoyé il y a 2 semaines sans réponse' },
    { title: 'Préparer présentation App Mobile Acme',    status: 'TODO', priority: 'HIGH',   clientId: acme.id,   dueDate: d(3),  dealId: deal2.id },
    // En cours
    { title: 'Rédiger cahier des charges Zénith Conseil',status: 'IN_PROGRESS', priority: 'MEDIUM', clientId: zenith.id, dueDate: d(7) },
    { title: 'Audit SEO site Zénith',                    status: 'IN_PROGRESS', priority: 'LOW',    clientId: zenith.id, dueDate: d(14) },
    // À faire
    { title: 'Mettre à jour portfolio avec projets 2026',status: 'TODO', priority: 'LOW',    dueDate: d(30), description: 'Ajouter Acme, Nova et Pixel Studio' },
    { title: 'Renouveler assurance RC Pro',              status: 'TODO', priority: 'MEDIUM', dueDate: d(20), description: 'Échéance annuelle' },
    { title: 'Planifier réunion bilan Q1 avec Acme',     status: 'TODO', priority: 'MEDIUM', clientId: acme.id, dueDate: d(8) },
    // Terminées
    { title: 'Envoyer contrat Nova Agency',              status: 'DONE', priority: 'HIGH',   clientId: nova.id,  dueDate: d(-15) },
    { title: 'Installation environnement dev Acme',      status: 'DONE', priority: 'MEDIUM', clientId: acme.id,  dueDate: d(-20) },
  ]})

  console.log('✓ Tâches créées')

  console.log('\n✅ Seed complet — données 2026 chargées')
  console.log(`   4 clients  ·  7 deals  ·  4 devis  ·  8 factures`)
  console.log(`   4 projets  ·  29 tâches  ·  5 abonnements`)
}

main().catch(console.error).finally(() => prisma.$disconnect())
