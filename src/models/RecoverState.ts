// models/RecoverState.ts
import mongoose from "mongoose";

const recoverStateSchema = new mongoose.Schema({
  _id: { type: String, default: "recover_state" }, // 固定唯一
  lastSignature: { type: String, default: null },
  lastSlot: { type: Number, default: 0 },
  updatedAt: { type: Date, default: Date.now },
});

export const RecoverState = mongoose.model("RecoverState", recoverStateSchema);
