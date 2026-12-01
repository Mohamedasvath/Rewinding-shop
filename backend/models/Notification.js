import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    type:       { type: String, default: "worker_record" },
    workerName: { type: String, required: true },
    workerId:   { type: mongoose.Schema.Types.ObjectId, ref: "Worker" },
    recordId:   { type: mongoose.Schema.Types.ObjectId, ref: "QualityRecord" },
    srfNumber:  { type: String, default: "" },
    companyName:{ type: String, default: "" },
    message:    { type: String, default: "" },
    read:       { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("Notification", notificationSchema);
