import Worker from "../models/Worker.js";
import jwt from "jsonwebtoken";

/* ── Helper: generate JWT for a worker ── */
const signToken = (worker) =>
  jwt.sign(
    { id: worker._id, role: "worker", name: worker.name },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

/* ── ADMIN: Create worker ── */
export const createWorker = async (req, res) => {
  try {
    const { name, phone, pin } = req.body;
    if (!name || !phone || !pin)
      return res.status(400).json({ message: "Name, phone, and PIN are required." });

    const existing = await Worker.findOne({ phone });
    if (existing)
      return res.status(409).json({ message: "A worker with this phone number already exists." });

    const worker = await Worker.create({ name, phone, pin });
    res.status(201).json({ message: "Worker created successfully", worker: { _id: worker._id, name: worker.name, phone: worker.phone, isActive: worker.isActive } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── ADMIN: Get all workers ── */
export const getWorkers = async (req, res) => {
  try {
    const workers = await Worker.find().select("-pin").sort({ createdAt: -1 });
    res.json(workers);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── ADMIN: Update worker (name / phone / isActive / reset PIN) ── */
export const updateWorker = async (req, res) => {
  try {
    const { name, phone, pin, isActive } = req.body;
    const worker = await Worker.findById(req.params.id);
    if (!worker) return res.status(404).json({ message: "Worker not found." });

    if (name !== undefined)     worker.name     = name;
    if (phone !== undefined)    worker.phone    = phone;
    if (isActive !== undefined) worker.isActive = isActive;
    if (pin)                    worker.pin      = pin;   // pre-save hook will rehash

    await worker.save();
    res.json({ message: "Worker updated.", worker: { _id: worker._id, name: worker.name, phone: worker.phone, isActive: worker.isActive } });
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ message: "Phone number already in use by another worker." });
    res.status(500).json({ message: err.message });
  }
};

/* ── ADMIN: Delete worker ── */
export const deleteWorker = async (req, res) => {
  try {
    const worker = await Worker.findById(req.params.id);
    if (!worker) return res.status(404).json({ message: "Worker not found." });
    await worker.deleteOne();
    res.json({ message: "Worker deleted successfully." });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── PUBLIC: Worker login ── */
export const loginWorker = async (req, res) => {
  try {
    const { name, phone, pin } = req.body;
    if (!name || !phone || !pin)
      return res.status(400).json({ message: "Name, phone, and PIN are required." });

    const worker = await Worker.findOne({ phone });
    if (!worker)
      return res.status(401).json({ message: "Invalid credentials." });

    if (!worker.isActive)
      return res.status(403).json({ message: "Account is deactivated. Contact admin." });

    // Name check (case-insensitive)
    if (worker.name.trim().toLowerCase() !== name.trim().toLowerCase())
      return res.status(401).json({ message: "Invalid credentials." });

    const isMatch = await worker.matchPin(pin);
    if (!isMatch)
      return res.status(401).json({ message: "Invalid credentials." });

    const token = signToken(worker);
    res.json({
      message: "Login successful",
      token,
      worker: { _id: worker._id, name: worker.name, phone: worker.phone, role: "worker" },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ── WORKER: Get own info (from token) ── */
export const getWorkerMe = async (req, res) => {
  try {
    res.json({ worker: req.worker });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
