import { prisma } from "../../lib/prisma.js";

import { opportunityRepository } from "../opportunity/opportunity.repository.js";

import { DraftNotFoundError } from "./outreach-draft.service.js";
import { OutreachOpportunityNotFoundError } from "./contact-enrichment.service.js";

/**
 * A card answers one person's question, so it belongs to that person.
 *
 * Ownership is written when the research is ingested (`ownerId`), not claimed
 * later and never shared: a card is the result of a specific user's input, so
 * another user must not see it, edit it, or draft from its contacts. There is
 * no pool and no lottery — a card with no owner is a card whose research call
 * carried no user, which is a data problem to fix at ingest, not a free-for-all.
 */
export const opportunityOwnershipService = {
  /** Only the cards this operator created from their own research. */
  listForOperator(operatorId: string) {
    return opportunityRepository.findOwnedBy(operatorId);
  },

  /**
   * Refuse a card that is not this operator's.
   *
   * A card that does not exist and a card that belongs to somebody else give
   * the same answer, so the response cannot be used to discover which ids are
   * real.
   */
  async assertOwnedBy(opportunityId: string, operatorId: string): Promise<void> {
    const card = await prisma.opportunity.findUnique({
      where: { id: opportunityId },
      select: { ownerId: true },
    });

    if (!card || card.ownerId !== operatorId) {
      throw new OutreachOpportunityNotFoundError();
    }
  },

  /** The same rule for a draft: reach it through the card that owns it. */
  async assertDraftOwnedBy(draftId: string, operatorId: string): Promise<void> {
    const draft = await prisma.outreachDraft.findUnique({
      where: { id: draftId },
      select: { opportunity: { select: { ownerId: true } } },
    });

    if (!draft || draft.opportunity.ownerId !== operatorId) {
      throw new DraftNotFoundError();
    }
  },
};
