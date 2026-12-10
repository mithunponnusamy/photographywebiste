import { db } from "@/lib/db";

/**
 * Database-backed limiter, so the limit holds across serverless instances.
 * One atomic upsert per attempt: starts a new window when the old one expired.
 * Returns true when `key` has exceeded `max` attempts in the current window.
 * Fails open if the database call errors (login itself needs the DB anyway).
 */
export async function tooManyAttempts(key: string, max = 8, windowMs = 15 * 60_000) {
  const resetAt = new Date(Date.now() + windowMs);
  try {
    const rows = await db.$queryRaw<{ count: number }[]>`
      INSERT INTO "LoginAttempt" ("key", "count", "resetAt")
      VALUES (${key}, 1, ${resetAt})
      ON CONFLICT ("key") DO UPDATE SET
        "count"   = CASE WHEN "LoginAttempt"."resetAt" < NOW() THEN 1 ELSE "LoginAttempt"."count" + 1 END,
        "resetAt" = CASE WHEN "LoginAttempt"."resetAt" < NOW() THEN ${resetAt} ELSE "LoginAttempt"."resetAt" END
      RETURNING "count"`;
    return (rows[0]?.count ?? 0) > max;
  } catch {
    return false;
  }
}

export async function clearAttempts(key: string) {
  await db.loginAttempt.delete({ where: { key } }).catch(() => {});
}

/** Housekeeping: drop expired windows. Safe to call occasionally. */
export async function pruneAttempts() {
  await db.loginAttempt.deleteMany({ where: { resetAt: { lt: new Date() } } });
}
