/**
 * Escapes special regular expression characters so user search input
 * cannot trigger invalid regex errors or catastrophic backtracking (ReDoS).
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
