-- Contacts belong to the user they were enriched for. Two users researching the
-- same company keep separate rows instead of sharing addresses.
ALTER TABLE "Contact" ADD COLUMN "ownerId" TEXT;

DROP INDEX IF EXISTS "Contact_companyId_email_key";

CREATE UNIQUE INDEX "Contact_ownerId_companyId_email_key" ON "Contact"("ownerId", "companyId", "email");
CREATE INDEX "Contact_ownerId_idx" ON "Contact"("ownerId");

-- Credit ledger: one row per billable action, attributed to the user.
CREATE TABLE "UsageEvent" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "credits" INTEGER NOT NULL DEFAULT 1,
    "opportunityId" TEXT,
    "contactId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UsageEvent_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "UsageEvent_ownerId_createdAt_idx" ON "UsageEvent"("ownerId", "createdAt");
CREATE INDEX "UsageEvent_kind_idx" ON "UsageEvent"("kind");

-- Server-only access path, matching the other GTM tables.
ALTER TABLE "UsageEvent" ENABLE ROW LEVEL SECURITY;
