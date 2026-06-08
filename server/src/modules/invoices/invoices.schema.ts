import { z } from "zod";

export const invoiceStatusSchema = z.object({
  status: z.enum(["PAID", "UNPAID", "CANCELLED"]),
});
