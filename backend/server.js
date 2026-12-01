import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import serviceRoutes from "./routes/serviceRoutes.js";
import { errorHandler } from "./middleware/errorMiddleware.js";
import adminAuthRoutes from "./routes/adminAuthRoutes.js";
import dChallanRoutes from "./routes/dChallanRoutes.js";

//


import technicianRoutes from "./routes/technicianRoutes.js";
import statusRoutes from "./routes/statusRoutes.js";
import qualityRecordRoutes from "./routes/qualityRecordRoutes.js";
import workerRoutes from "./routes/workerRoutes.js";
import adminWorkerRoutes from "./routes/adminWorkerRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import motorRequestRoutes from "./routes/motorRequestRoutes.js";
import passwordSettingsRoutes from "./routes/passwordSettingsRoutes.js";



dotenv.config();
connectDB();

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/service", serviceRoutes);
app.use("/api/admin/auth", adminAuthRoutes);

//new routes 


app.use("/api/technicians", technicianRoutes);
app.use("/api/status", statusRoutes);
app.use("/api/quality-record", qualityRecordRoutes);
app.use("/api/dchallan", dChallanRoutes);

/* Worker & Worker Management routes */
app.use("/api/worker", workerRoutes);
app.use("/api/admin/workers", adminWorkerRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/motor-requests", motorRequestRoutes);
app.use("/api/settings/passwords", passwordSettingsRoutes);


app.get("/", (req, res) => {
  res.send("API Running ✅");
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
