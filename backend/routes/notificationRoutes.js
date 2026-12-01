import Notification from "../models/Notification.js";
import { protect }   from "../middleware/authMiddleware.js";
import jwt           from "jsonwebtoken";
import Admin         from "../models/Admin.js";
import express       from "express";

const router = express.Router();

/* ── In-memory SSE client Set (kept for optional real-time push) ── */
const sseClients = new Set();

export const pushNotification = (payload) => {
  const data = JSON.stringify(payload);
  for (const client of sseClients) {
    try { client.write(`data: ${data}\n\n`); }
    catch { sseClients.delete(client); }
  }
};

/* ═══════════════════════════════════════════════
   GET /api/notifications/stream  — SSE (optional)
   Token via ?token= because EventSource can't
   send custom headers.
═══════════════════════════════════════════════ */
router.get("/stream", async (req, res) => {
  const token = req.query.token;
  if (!token) return res.status(401).json({ message: "No token" });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const admin   = await Admin.findById(decoded.id).select("-password");
    if (!admin) return res.status(401).json({ message: "Admin not found" });
  } catch {
    return res.status(401).json({ message: "Invalid token" });
  }

  res.setHeader("Content-Type",      "text/event-stream");
  res.setHeader("Cache-Control",     "no-cache");
  res.setHeader("Connection",        "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
  res.write(`data: ${JSON.stringify({ type: "connected" })}\n\n`);

  const ping = setInterval(() => {
    try { res.write(`: ping\n\n`); } catch { clearInterval(ping); }
  }, 25_000);
  sseClients.add(res);
  req.on("close", () => { clearInterval(ping); sseClients.delete(res); });
});

/* ═══════════════════════════════════════════════
   GET /api/notifications  — list (admin, newest first)
═══════════════════════════════════════════════ */
router.get("/", protect, async (req, res) => {
  try {
    const list = await Notification.find().sort({ createdAt: -1 }).limit(100);
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   GET /api/notifications/unread-count
═══════════════════════════════════════════════ */
router.get("/unread-count", protect, async (req, res) => {
  try {
    const count = await Notification.countDocuments({ read: false });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   PATCH /api/notifications/mark-all-read
   ⚠ MUST be defined BEFORE /:id/read to avoid
     Express matching "mark-all-read" as an :id
═══════════════════════════════════════════════ */
router.patch("/mark-all-read", protect, async (req, res) => {
  try {
    await Notification.updateMany({ read: false }, { read: true });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ═══════════════════════════════════════════════
   PATCH /api/notifications/:id/read
═══════════════════════════════════════════════ */
router.patch("/:id/read", protect, async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { read: true });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
