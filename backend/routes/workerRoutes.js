import express from "express";
import { protectWorker } from "../middleware/workerAuth.js";
import { loginWorker, getWorkerMe } from "../controllers/workerController.js";
import QualityRecord from "../models/QualityRecord.js";
import Notification from "../models/Notification.js";
import { pushNotification } from "./notificationRoutes.js";
import upload from "../middleware/upload.js";

const router = express.Router();

/* ── PUBLIC: Worker login ── */
router.post("/auth/login", loginWorker);

/* ── PROTECTED: Worker self-info ── */
router.get("/auth/me", protectWorker, getWorkerMe);

/* ── PROTECTED: Get latest 5 quality records (worker-uploaded + all, limited) ── */
router.get("/quality-records", protectWorker, async (req, res) => {
  try {
    const records = await QualityRecord.find()
      .sort({ createdAt: -1 })
      .limit(5);
    res.json(records);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ── PROTECTED: Worker creates a quality record ── */
router.post("/quality-records", protectWorker, upload.single("assembledImage"), async (req, res) => {
  try {
    const parseIfString = (val) => {
      if (!val) return {};
      if (typeof val === "object") return val;
      try { return JSON.parse(val); } catch { return {}; }
    };

    let data = { ...req.body };
    ["inspectionTesting","coreDetails","conditionDetails","paperDetails",
     "windingDetails","processDetails","assemblingTesting","efficiencyDetails"].forEach(k => {
      data[k] = parseIfString(data[k]);
    });
    if (data.assembledProof) data.assembledProof = parseIfString(data.assembledProof);

    // Fix dates
    ["date","partyGPDate","dNoteDate","billDate"].forEach(f => {
      if (data[f]) {
        const p = new Date(data[f]);
        if (!isNaN(p)) data[f] = p; else delete data[f];
      } else delete data[f];
    });

    if (req.file) {
      data.assembledProof = { ...(data.assembledProof || {}), imageUrl: req.file.path };
    }

    // Tag the record with who uploaded it
    data.uploadedBy = {
      workerId:   req.worker._id,
      workerName: req.worker.name,
    };

    const record = await QualityRecord.create(data);

    /* ── Save notification to DB ── */
    try {
      const notif = await Notification.create({
        type:        "worker_record",
        workerName:  req.worker.name,
        workerId:    req.worker._id,
        recordId:    record._id,
        srfNumber:   record.srfNumber  || "",
        companyName: record.companyName || "",
        message:     `${req.worker.name} added a new Quality Record` +
                     (record.srfNumber ? ` for SRF #${record.srfNumber}` : "") +
                     (record.companyName ? ` — ${record.companyName}` : ""),
      });

      /* ── Push real-time event to all admin SSE clients ── */
      pushNotification({
        type:        "new_worker_record",
        _id:         notif._id,
        workerName:  req.worker.name,
        workerId:    String(req.worker._id),
        recordId:    String(record._id),
        srfNumber:   record.srfNumber  || "",
        companyName: record.companyName || "",
        message:     notif.message,
        createdAt:   notif.createdAt,
      });
    } catch (notifErr) {
      /* Notification failure must NOT fail the record save */
      console.error("Notification error:", notifErr.message);
    }

    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
