/**
 * Shariah status has two spellings in this codebase:
 *   - application code uses uppercase:  HALAL | DOUBTFUL | HARAM
 *   - the database stores title case:   Halal | Doubtful | Haram  (CHECK constraint on shariah_checks)
 * Convert at the boundary with these helpers instead of comparing raw strings.
 */
export const STATUS = Object.freeze({ HALAL: 'HALAL', DOUBTFUL: 'DOUBTFUL', HARAM: 'HARAM' });

/** Any spelling ("Halal", "halal", "HALAL") -> "HALAL". Unknown/empty -> null. */
export const toAppStatus = (status) => {
  if (!status) return null;
  const upper = String(status).trim().toUpperCase();
  return STATUS[upper] ?? null;
};

/** Any spelling -> "Halal" | "Doubtful" | "Haram" for writing to the database. */
export const toDbStatus = (status) => {
  const app = toAppStatus(status);
  return app ? app.charAt(0) + app.slice(1).toLowerCase() : null;
};
