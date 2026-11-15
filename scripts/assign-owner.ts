import "dotenv/config";

import { prisma } from "../src/lib/prisma.js";

/**
 * Attribute existing data to one user.
 *
 * Cards and contacts created before ownership existed have no owner, so they
 * are invisible in that user's pipeline. This assigns them in one pass.
 *
 *   env -u PORT npx tsx scripts/assign-owner.ts <userId> --dry-run
 *   env -u PORT npx tsx scripts/assign-owner.ts <userId>
 */
async function main() {
  const ownerId = process.argv[2]?.trim();
  const dryRun = process.argv.includes("--dry-run");

  if (!ownerId) {
    console.error("usage: npx tsx scripts/assign-owner.ts <userId> [--dry-run]");
    process.exit(1);
  }

  const ownerlessCards = await prisma.opportunity.findMany({
    where: { ownerId: null },
    select: { id: true, title: true },
  });

  const ownerlessContacts = await prisma.contact.count({ where: { ownerId: null } });

  console.log(`cards without owner: ${ownerlessCards.length}`);
  console.log(`contacts without owner: ${ownerlessContacts}`);

  if (ownerlessCards.length > 0) {
    console.log(
      "cards:",
      ownerlessCards.map((card) => card.title).join(" | "),
    );
  }

  if (dryRun) {
    console.log("dry run: nothing written");
    return;
  }

  const cards = await prisma.opportunity.updateMany({
    where: { ownerId: null },
    data: { ownerId },
  });

  const contacts = await prisma.contact.updateMany({
    where: { ownerId: null },
    data: { ownerId },
  });

  console.log(`assigned ${cards.count} cards and ${contacts.count} contacts to ${ownerId}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
