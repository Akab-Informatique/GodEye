// DEV ONLY: fake jobs (negative psaId) so the UI has something to show before a real PSA sync.
// Usage: npm run db:demo        Remove: npm run db:demo -- clear
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

async function main() {
  await db.job.deleteMany({ where: { psaId: { lt: 0 } } });
  if (process.argv.includes("clear")) return console.log("Demo jobs removed");
  const cities = ["Montreal", "Laval", "Longueuil", "Brossard", "Terrebonne", "Saint-Laurent", "Blainville"];
  const customers = ["Intact", "Desjardins", "Belair", "Aviva", "La Capitale", "Private client", "Co-op housing"];
  const names = ["Water loss", "Fire & smoke", "Mould remediation", "Sewage backup", "Duct cleaning", "Contents pack-out"];
  const managers = ["Alex T.", "Marie L.", "Sam B.", "Nadia R."];
  const now = Date.now();
  for (let i = 1; i <= 140; i++) {
    const created = new Date(now - Math.random() * 330 * 864e5);
    const status = Math.random() < 0.28 ? "Open" : Math.random() < 0.93 ? "Closed" : "On hold";
    const city = pick(cities);
    const number = `${created.getFullYear() % 100}-${String(1000 + i)}`;
    await db.job.create({
      data: {
        psaId: -i,
        number,
        name: `${pick(names)} - ${Math.floor(Math.random() * 9000 + 100)} Rue ${pick(["Sherbrooke", "Papineau", "Decarie", "Cote-Vertu"])}`,
        customer: pick(customers),
        claimNumber: Math.random() < 0.7 ? `CLM-${Math.floor(Math.random() * 900000 + 100000)}` : null,
        address: `${Math.floor(Math.random() * 9000 + 100)} Rue ${pick(["Sherbrooke", "Papineau", "Decarie"])}`,
        state: "QC",
        city,
        manager: pick(managers),
        createdPsa: created,
        status,
        raw: ["demo"],
      },
    });
  }
  console.log("Demo jobs created");
}
main().finally(() => db.$disconnect());
