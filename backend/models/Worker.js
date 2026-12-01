import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const workerSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    phone:    { type: String, required: true, unique: true, trim: true },
    pin:      { type: String, required: true },        // bcrypt-hashed
    isActive: { type: Boolean, default: true },
    role:     { type: String, default: "worker" },
  },
  { timestamps: true }
);

/* ── Hash PIN before save ── */
/* Mongoose 9: async hooks do NOT receive next(), just return/throw */
workerSchema.pre("save", async function () {
  if (!this.isModified("pin")) return;
  this.pin = await bcrypt.hash(this.pin, 10);
});

/* ── Compare PIN helper ── */
workerSchema.methods.matchPin = async function (candidatePin) {
  return bcrypt.compare(candidatePin, this.pin);
};

export default mongoose.model("Worker", workerSchema);
