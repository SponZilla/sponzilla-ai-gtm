import type { RequestHandler } from "express";

import { requireInternalAdmin } from "./require-internal-admin.js";
import { requireSponzillaAdmin } from "./require-sponzilla-admin.js";

/**
 * Two callers reach the outreach stages: a person in the SponZilla app, and
 * the service's own scripts.
 *
 * A browser sends a session token, so the controller keeps that request to the
 * operator's own cards. The internal key is 64 hex characters with no dots, so
 * the two credentials cannot be confused, and an internal request is not tied
 * to a person — it acts on whichever card it is given.
 */
export const requireOperatorAccess: RequestHandler = (req, res, next) => {
  const authorization = req.headers.authorization;
  const isServerKey =
    typeof authorization === "string" && /^Bearer [a-fA-F0-9]{64}$/.test(authorization);

  if (isServerKey) {
    requireInternalAdmin(req, res, next);
    return;
  }

  requireSponzillaAdmin(req, res, next);
};
