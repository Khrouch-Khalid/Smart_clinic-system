import type { ZodError } from "zod";

export function zodMessage(err: ZodError): string {
  const first = err.issues[0];
  if (!first) return "Invalid input";
  const field = first.path.length ? `${first.path.join(".")}: ` : "";
  return `${field}${first.message}`;
}
