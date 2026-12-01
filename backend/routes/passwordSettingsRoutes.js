import express from "express";
import bcrypt from "bcryptjs";
import SystemSetting from "../models/SystemSetting.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

const VALID_SECTIONS = new Set(["customerDirectory", "qualityRecordView"]);

const formatStatus = (doc) => ({
  configured:               !!doc?.passwordHash,
  allowOpenWithoutPassword: !!doc?.allowOpenWithoutPassword,
  updatedAt:                doc?.updatedAt || null,
});

/* ── Shared handlers (avoid duplicate route logic) ── */
const handleGetSection = async (req, res) => {
  try {
    const { section } = req.params;
    if (!VALID_SECTIONS.has(section)) {
      return res.status(400).json({ message: "Invalid section" });
    }
    const doc = await SystemSetting.findOne({ section }).select(
      "section passwordHash allowOpenWithoutPassword updatedAt"
    );
    res.json(formatStatus(doc));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const handleSaveSection = async (req, res) => {
  try {
    const { section } = req.params;
    if (!VALID_SECTIONS.has(section)) {
      return res.status(400).json({ message: "Invalid section" });
    }

    const password = String(req.body?.password ?? "");
    if (password.trim().length < 4) {
      return res.status(400).json({ message: "Password must be at least 4 characters" });
    }

    const passwordHash = await bcrypt.hash(password.trim(), 10);

    let doc = await SystemSetting.findOne({ section });
    if (doc) {
      doc.passwordHash = passwordHash;
      doc.allowOpenWithoutPassword = false;
      await doc.save();
    } else {
      doc = await SystemSetting.create({
        section,
        passwordHash,
        allowOpenWithoutPassword: false,
      });
    }

    res.json({
      message: "Password saved successfully",
      status:  formatStatus(doc),
    });
  } catch (err) {
    console.error("Save section password error:", err);
    res.status(500).json({ message: err.message });
  }
};

/* ──────────────────────────────────────────────────────────
   GET /api/settings/passwords
   Returns lock status for both sections (no hashes exposed)
────────────────────────────────────────────────────────── */
router.get("/", protect, async (req, res) => {
  try {
    const docs = await SystemSetting.find({
      section: { $in: ["customerDirectory", "qualityRecordView"] },
    }).select("section passwordHash allowOpenWithoutPassword updatedAt");

    const map = Object.fromEntries(docs.map(d => [d.section, d]));
    res.json({
      customerDirectory: formatStatus(map.customerDirectory),
      qualityRecordView: formatStatus(map.qualityRecordView),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────────────────────
   Static / prefixed routes MUST come BEFORE /:section
────────────────────────────────────────────────────────── */
router.get("/status/:section", protect, handleGetSection);

router.post("/verify", protect, async (req, res) => {
  try {
    const { section, password } = req.body || {};
    if (!VALID_SECTIONS.has(section)) {
      return res.status(400).json({ message: "Invalid section" });
    }

    const doc = await SystemSetting.findOne({ section });
    if (!doc || !doc.passwordHash) {
      if (doc?.allowOpenWithoutPassword) {
        return res.json({ valid: true, configured: false, allowOpenWithoutPassword: true });
      }
      return res.status(400).json({
        valid:      false,
        configured: false,
        message:    "No password configured. Please set one in System Settings.",
      });
    }

    const input = String(password ?? "").trim();
    if (!input) {
      return res.status(401).json({ valid: false, message: "Password is required" });
    }

    const isMatch = await bcrypt.compare(input, doc.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ valid: false, message: "Incorrect password. Please try again." });
    }

    res.json({ valid: true, configured: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/* ──────────────────────────────────────────────────────────
   Direct section routes:
   GET/POST/PUT/DELETE /api/settings/passwords/:section
   (supports customerDirectory & qualityRecordView)
────────────────────────────────────────────────────────── */
router.get("/:section",    protect, handleGetSection);
router.post("/:section",   protect, handleSaveSection);
router.put("/:section",    protect, handleSaveSection);

router.delete("/:section", protect, async (req, res) => {
  try {
    const { section } = req.params;
    if (!VALID_SECTIONS.has(section)) {
      return res.status(400).json({ message: "Invalid section" });
    }

    const allowOpen = req.body?.allowOpen === true || req.query?.allowOpen === "true";

    let doc = await SystemSetting.findOne({ section });
    if (doc) {
      doc.passwordHash = null;
      doc.allowOpenWithoutPassword = allowOpen;
      await doc.save();
    } else {
      doc = await SystemSetting.create({
        section,
        passwordHash:             null,
        allowOpenWithoutPassword: allowOpen,
      });
    }

    res.json({
      message: allowOpen
        ? "Password removed. Access is currently open without a passcode."
        : "Password removed. Access remains locked until a new password is set.",
      status: formatStatus(doc),
    });
  } catch (err) {
    console.error("Remove section password error:", err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
