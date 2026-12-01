import mongoose from "mongoose";

const systemSettingSchema = new mongoose.Schema(
  {
    /* Section key: "customerDirectory" | "qualityRecordView" */
    section: {
      type:     String,
      required: true,
      unique:   true,
      enum:     ["customerDirectory", "qualityRecordView"],
    },
    /* Bcrypt-hashed passcode (never stored or returned in plain text) */
    passwordHash: {
      type:    String,
      default: null,
    },
    /* Explicit admin opt-in if password is removed without setting a new one */
    allowOpenWithoutPassword: {
      type:    Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("SystemSetting", systemSettingSchema);
