// Local-only Postgres for development when Docker is not available.
// Usage: npm run dev:db   (keeps running; data lives in .devdb/)
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";

const dir = ".devdb";
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: "godeye",
  password: "godeye",
  port: 5432,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

async function main() {
  if (!existsSync(`${dir}/PG_VERSION`)) await pg.initialise();
  await pg.start();
  try {
    await pg.createDatabase("godeye");
  } catch {
    /* already exists */
  }
  console.log("Dev Postgres ready on postgresql://godeye:godeye@localhost:5432/godeye");
  process.on("SIGINT", async () => {
    await pg.stop();
    process.exit(0);
  });
}
main();
