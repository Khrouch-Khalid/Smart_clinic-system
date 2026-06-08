import { Router } from "express";
import { authenticate } from "../../middleware/authenticate";
import { authorize } from "../../middleware/authorize";
import { validate } from "../../middleware/validate";
import { invoiceStatusSchema } from "./invoices.schema";
import { getOrCreateInvoice, updateInvoiceStatus, getAllInvoices } from "./invoices.service";

const router = Router();

// Get or create invoice for an appointment
router.post("/appointment/:appointmentId", authenticate, authorize("ADMIN", "RECEPTIONIST", "DOCTOR"), async (req, res) => {
  try {
    const invoice = await getOrCreateInvoice(req.params["appointmentId"] as string);
    res.json(invoice);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Update status (mark paid / unpaid / cancelled)
router.patch("/:id/status", authenticate, authorize("ADMIN", "RECEPTIONIST"), validate(invoiceStatusSchema), async (req, res) => {
  try {
    const { status } = req.body as { status: "PAID" | "UNPAID" | "CANCELLED" };
    const invoice = await updateInvoiceStatus(req.params["id"] as string, status);
    res.json(invoice);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// List all invoices (admin only)
router.get("/", authenticate, authorize("ADMIN", "RECEPTIONIST"), async (req, res) => {
  try {
    const status   = req.query["status"]   as string | undefined;
    const dateFrom = req.query["dateFrom"] as string | undefined;
    const dateTo   = req.query["dateTo"]   as string | undefined;
    const invoices = await getAllInvoices({
      ...(status   && { status }),
      ...(dateFrom && { dateFrom }),
      ...(dateTo   && { dateTo }),
    });
    res.json(invoices);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
