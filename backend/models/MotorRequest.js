import mongoose from "mongoose";

const motorRequestSchema = new mongoose.Schema(
  {
    /* Customer details */
    customerName:      { type: String, required: true },
    phone:             { type: String, required: true },
    address:           { type: String, required: true },

    /* Motor details */
    motorDetails: {
      make:         String,
      hp:           String,
      serialNumber: String,
    },

    /* Problem */
    natureOfComplaint: { type: String, required: true },

    /* Workflow status */
    status: {
      type:    String,
      enum:    ["pending", "approved", "rejected"],
      default: "pending",
    },

    /* Filled when approved — links to created Service */
    serviceId: { type: mongoose.Schema.Types.ObjectId, ref: "Service", default: null },

    /* Filled when rejected */
    rejectionReason: { type: String, default: "" },

    /* Track if admin has viewed this request */
    adminRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model("MotorRequest", motorRequestSchema);
