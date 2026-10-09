import { AuthService } from "../src/modules/admin/auth.service";
import { pool } from "../src/db/pool";

/**
 * Usage: npx tsx scripts/changeAdminPassword.ts <username> <newPassword>
 * Updates the password_hash for an existing admin_users row in place.
 */
async function main() {
  const [username, newPassword] = process.argv.slice(2);
  if (!username || !newPassword) {
    console.error("Usage: npx tsx scripts/changeAdminPassword.ts <username> <newPassword>");
    process.exit(1);
  }
  const admin = await AuthService.updatePassword(username, newPassword);
  console.log(`Password updated for: ${admin.username} (id ${admin.id})`);
  await pool.end();
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
