/**
 * Normalizes stdout for competitive programming output comparison:
 * normalizes CRLF to LF, trims trailing horizontal whitespace per line,
 * and strips trailing newlines.
 */
export function normalizeJudgeOutput(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+$/g, ""))
    .join("\n")
    .replace(/\n+$/g, "");
}
