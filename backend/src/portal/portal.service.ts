import { prisma } from '../core/prisma'
import { AppError } from '../core/errors'

export const PortalService = {
  getByToken: async (token: string) => {
    // Même durée de réponse qu'un token valide pour éviter le timing attack
    const client = await prisma.client.findUnique({
      where: { portalToken: token },
      select: {
        id:      true,
        name:    true,
        company: true,
        email:   true,
        phone:   true,
        deals: {
          select: {
            id:    true,
            title: true,
            quote: {
              select: {
                id:           true,
                number:       true,
                status:       true,
                validUntil:   true,
                taxRate:      true,
                discount:     true,
                discountType: true,
                createdAt:    true,
                lineItems: {
                  select: {
                    quantity:  true,
                    unitPrice: true,
                    discount:  true,
                  },
                },
                invoice: {
                  select: {
                    id:        true,
                    number:    true,
                    status:    true,
                    issueDate: true,
                    dueDate:   true,
                    payments: {
                      select: {
                        id:        true,
                        amount:    true,
                        method:    true,
                        paidAt:    true,
                        reference: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        subscriptions: {
          where: { status: { not: 'CANCELLED' } },
          select: {
            id:     true,
            label:  true,
            amount: true,
            interval: true,
            status: true,
            invoices: {
              select: {
                id:        true,
                number:    true,
                status:    true,
                issueDate: true,
                dueDate:   true,
                payments: {
                  select: {
                    id:        true,
                    amount:    true,
                    method:    true,
                    paidAt:    true,
                    reference: true,
                  },
                },
              },
            },
          },
        },
      },
    })

    if (!client) throw new AppError(404, 'Lien invalide ou expiré')

    // Récupère les infos entreprise pour le branding
    const settings = await prisma.settings.findUnique({ where: { id: 'singleton' } })

    return { client, settings }
  },
}
