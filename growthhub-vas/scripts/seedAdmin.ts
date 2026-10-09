import { AuthService } from "../src/modules/admin/auth.service";
import { pool } from "../src/db/pool";

/**
 * Usage: tsx scripts/seedAdmin.ts <username> <password>
 * Creates the first super_admin account so someone can log into the dashboard.
 */
async function main() {
  const [username, password] = process.argv.slice(2);
  if (!username || !password) {
    console.error("Usage: tsx scripts/seedAdmin.ts <username> <password>");
    process.exit(1);
  }
  const admin = await AuthService.createAdmin(username, password, "super_admin");
  console.log(`Created super_admin: ${admin.username} (id ${admin.id})`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
