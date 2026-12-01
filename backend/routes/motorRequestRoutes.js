import express from "express";
import MotorRequest from "../models/MotorRequest.js";
import Notification from "../models/Notification.js";
import { pushNotification } from "./notificationRoutes.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

/* ─────────────────────────────────────────
   PUBLIC: Customer submits a motor request
───────────────────────────────────────── */
router.post("/", async (req, res) => {
  try {
    const { customerName, phone, address, motorDetails, natureOfComplaint } = req.body;

    if (!customerName?.trim()) return res.status(400).json({ message: "Customer name is required" });
    if (!phone?.trim())        return res.status(400).json({ message: "Phone number is required" });
    if (!address?.trim())      return res.status(400).json({ message: "Address is required" });
    if (!natureOfComplaint?.trim()) return res.status(400).json({ message: "Problem description is required" });

    const request = await MotorRequest.create({
      customerName:      customerName.trim(),
      phone:             phone.trim(),
      address:           address.trim(),
      motorDetails:      motorDetails || {},
      natureOfComplaint: natureOfComplaint.trim(),
    });

    /* ── Save notification for admin (non-blocking) ── */
    try {
      const motorParts = [
        motorDetails?.make,
        motorDetails?.hp ? `${motorDetails.hp}HP` : "",
        motorDetails?.serialNumber ? `S/N: ${motorDetails.serialNumber}` : "",
      ].filter(Boolean).join(" · ");

      const notif = await Notification.create({
        type:        "motor_request",
        workerName:  customerName.trim(),   // stores customer name for existing schema
        workerId:    null,
        recordId:    request._id,
        srfNumber:   "",
        companyName: motorParts || customerName.trim(),
        message:
          `New Customer Request from ${customerName.trim()}` +
          (motorParts ? ` (${motorParts})` : ""),
      });

      pushNotification({
        type:        "motor_request",
        _id:         notif._id,
        workerName:  customerName.trim(),
        companyName: motorParts || customerName.trim(),
        recordId:    String(request._id),
        srfNumber:   "",
        message:     notif.message,
        createdAt:   notif.createdAt,
      });
    } catch (notifErr) {
      console.error("Motor request notification error:", notifErr.message);
    }

    res.status(201).json(request);
  } catch (err) {
    console.error("Motor request POST error:", err);
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────
   ADMIN: Manually add a Customer Request
   (Saves in MotorRequest collection with pending status)
────────────────────────────────────────── */
router.post("/admin", protect, async (req, res) => {
  try {
    const { customerName, phone, address, motorDetails, natureOfComplaint } = req.body;

    if (!customerName?.trim())      return res.status(400).json({ message: "Customer name is required" });
    if (!phone?.trim())             return res.status(400).json({ message: "Phone number is required" });
    if (!address?.trim())           return res.status(400).json({ message: "Address is required" });
    if (!natureOfComplaint?.trim()) return res.status(400).json({ message: "Problem description is required" });

    const request = await MotorRequest.create({
      customerName:      customerName.trim(),
      phone:             phone.trim(),
      address:           address.trim(),
      motorDetails: {
        make:         motorDetails?.make?.trim()         || "",
        hp:           motorDetails?.hp?.trim()           || "",
        serialNumber: motorDetails?.serialNumber?.trim() || "",
      },
      natureOfComplaint: natureOfComplaint.trim(),
      status:            "pending",
      adminRead:         true,
    });

    res.status(201).json(request);
  } catch (err) {
    console.error("Admin add motor request error:", err);
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────
   ADMIN: Get all motor requests
   GET /api/motor-requests?status=pending
────────────────────────────────────────── */
router.get("/", protect, async (req, res) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    const requests = await MotorRequest.find(filter).sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────
   ADMIN: Unread pending count
────────────────────────────────────────── */
router.get("/unread-count", protect, async (req, res) => {
  try {
    const count = await MotorRequest.countDocuments({ status: "pending", adminRead: false });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────
   ADMIN: Mark a single request as read
────────────────────────────────────────── */
router.put("/:id/read", protect, async (req, res) => {
  try {
    await MotorRequest.findByIdAndUpdate(req.params.id, { adminRead: true });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────
   ADMIN: Allow / Approve — stays inside Customer Requests only
   (Does NOT create a Service record)
────────────────────────────────────────── */
router.put("/:id/approve", protect, async (req, res) => {
  try {
    const request = await MotorRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    /* Idempotent guard: already approved */
    if (request.status === "approved") {
      return res.json({ request, alreadyApproved: true });
    }

    request.status    = "approved";
    request.adminRead = true;
    await request.save();

    res.json({ request });
  } catch (err) {
    console.error("Approve error:", err);
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────
   ADMIN: Reject
────────────────────────────────────────── */
router.put("/:id/reject", protect, async (req, res) => {
  try {
    const request = await MotorRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: "Request not found" });

    request.status          = "rejected";
    request.rejectionReason = req.body.reason || "";
    request.adminRead       = true;
    await request.save();

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────
   ADMIN: Delete a specific Customer Request
   Deletes ONLY this document from motorrequests collection
────────────────────────────────────────── */
router.delete("/:id", protect, async (req, res) => {
  try {
    const deleted = await MotorRequest.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: "Customer request not found" });
    }
    res.json({ ok: true, deletedId: req.params.id });
  } catch (err) {
    console.error("Delete motor request error:", err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
