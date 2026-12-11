import { Router } from "express";

import { adminRateLimiter } from "../../middleware/admin-rate-limiter.js";
import { asyncHandler } from "../../middleware/async-handler.js";
import { requireOperatorAccess } from "../../middleware/require-operator-access.js";
import { requireSponzillaAdmin } from "../../middleware/require-sponzilla-admin.js";

import {
  approveOutreachDraft,
  createOutreachDraft,
  enrichContacts,
  getOutreachTargets,
  getOutreachUsage,
  listMyOpportunities,
  listOutreachDrafts,
  rejectOutreachDraft,
} from "./outreach.controller.js";

export const outreachRouter = Router();

/**
 * Rate limiting happens before authentication so repeated unauthorized
 * requests are restricted.
 */
outreachRouter.use(adminRateLimiter);

/**
 * Every path here starts with /outreach/.
 *
 * The internal-admin opportunity router is mounted on /api/v1/opportunities
 * and checks its key before any route matches, so a path such as
 * /opportunities/:id/enrich-contacts would be answered by that router's 401
 * and never reach this one.
 */
outreachRouter.get(
  "/outreach/opportunities",
  requireSponzillaAdmin,
  asyncHandler(listMyOpportunities),
);

/**
 * This month's credit spend for the signed-in user.
 */
outreachRouter.get(
  "/outreach/usage",
  requireSponzillaAdmin,
  asyncHandler(getOutreachUsage),
);

/**
 * Who to contact, ranked by persona fit, with LinkedIn URLs.
 * Read-only: the card owner's session may call it, and it costs no credits.
 */
outreachRouter.get(
  "/outreach/opportunities/:id/targets",
  requireOperatorAccess,
  asyncHandler(getOutreachTargets),
);

/**
 * Spend enrichment credits to turn targets into Contact rows.
 */
outreachRouter.post(
  "/outreach/opportunities/:id/enrich-contacts",
  requireOperatorAccess,
  asyncHandler(enrichContacts),
);

/**
 * Generate a draft email for one verified contact.
 */
outreachRouter.post(
  "/outreach/opportunities/:id/drafts",
  requireOperatorAccess,
  asyncHandler(createOutreachDraft),
);

outreachRouter.get(
  "/outreach/opportunities/:id/drafts",
  requireOperatorAccess,
  asyncHandler(listOutreachDrafts),
);

/**
 * The human gate: only an authenticated operator may approve or reject a
 * draft. Approving records a decision; it does not send anything.
 */
outreachRouter.post(
  "/outreach/drafts/:id/approve",
  requireSponzillaAdmin,
  asyncHandler(approveOutreachDraft),
);

outreachRouter.post(
  "/outreach/drafts/:id/reject",
  requireSponzillaAdmin,
  asyncHandler(rejectOutreachDraft),
);
