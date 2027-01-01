export class GameError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "GameError";
    this.status = status;
  }
}

/**
 * A short, log-safe description of an error: its name, Postgres code when
 * there is one, and the start of its message. Query parameters are never
 * included, so goal text and passwords stay out of the logs.
 */
export function describeError(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const code =
    "code" in error && typeof error.code === "string" ? ` ${error.code}` : "";
  const message = redact(error.message).replace(/\s+/g, " ").slice(0, 160);
  const cause =
    error.cause instanceof Error ? ` (cause: ${error.cause.name}: ${redact(error.cause.message).slice(0, 80)})` : "";
  return `${error.name}${code}: ${message}${cause}`;
}

function redact(text: string): string {
  return text.replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://…");
}
