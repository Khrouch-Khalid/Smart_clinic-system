import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";
import { zodMessage } from "../lib/zodError";

export function validate(schema: ZodSchema, target: "body" | "query" | "params" = "body") {
  return (req: Request, res: Response, next: NextFunction) => {
    const parsed = schema.safeParse(req[target]);
    if (!parsed.success) {
      res.status(400).json({ error: zodMessage(parsed.error) });
      return;
    }
    // Replace with the parsed (and coerced) data so downstream code gets clean types
    (req as any)[target] = parsed.data;
    next();
  };
}
