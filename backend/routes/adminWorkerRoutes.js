import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
  createWorker,
  getWorkers,
  updateWorker,
  deleteWorker,
} from "../controllers/workerController.js";

const router = express.Router();

/* All routes require admin auth */
router.post("/",         protect, createWorker);
router.get("/",          protect, getWorkers);
router.put("/:id",       protect, updateWorker);
router.delete("/:id",    protect, deleteWorker);

export default router;
