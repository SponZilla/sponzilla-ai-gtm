import { prisma } from "../../lib/prisma.js";

/**
 * Who spent what.
 *
 * Enrichment and drafting cost real money on a user's behalf, so every billable
 * action is recorded against that user. Today this only reports usage; when
 * plans arrive, the same rows answer "does this user have allowance left?".
 */

export type UsageKind = "ENRICHMENT" | "DRAFT_GENERATION";

export interface UsageRecordInput {
  ownerId: string;
  kind: UsageKind;
  provider: string;
  credits?: number;
  opportunityId?: string | null;
  contactId?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface UsageSummary {
  ownerId: string;
  periodStart: string;
  totalCredits: number;
  events: number;
  byKind: Array<{ kind: string; provider: string; credits: number; events: number }>;
}

/** First instant of the current month, UTC — the natural billing window. */
export function startOfMonth(now: Date = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export const usageLedgerService = {
  /**
   * Record a spend. Zero-credit actions (a cache hit, a provider miss) are not
   * recorded: this ledger exists to account for money, not for calls.
   */
  async record(input: UsageRecordInput) {
    const credits = input.credits ?? 1;

    if (credits <= 0 || !input.ownerId) {
      return null;
    }

    return prisma.usageEvent.create({
      data: {
        ownerId: input.ownerId,
        kind: input.kind,
        provider: input.provider,
        credits,
        opportunityId: input.opportunityId ?? null,
        contactId: input.contactId ?? null,
        metadata: (input.metadata ?? undefined) as never,
      },
    });
  },

  /** This month's spend for one user, broken down by kind and provider. */
  async summary(ownerId: string, now: Date = new Date()): Promise<UsageSummary> {
    const periodStart = startOfMonth(now);

    const rows = await prisma.usageEvent.groupBy({
      by: ["kind", "provider"],
      where: { ownerId, createdAt: { gte: periodStart } },
      _sum: { credits: true },
      _count: { _all: true },
    });

    const byKind = rows.map((row) => ({
      kind: row.kind,
      provider: row.provider,
      credits: row._sum.credits ?? 0,
      events: row._count._all,
    }));

    return {
      ownerId,
      periodStart: periodStart.toISOString(),
      totalCredits: byKind.reduce((sum, row) => sum + row.credits, 0),
      events: byKind.reduce((sum, row) => sum + row.events, 0),
      byKind,
    };
  },
};
