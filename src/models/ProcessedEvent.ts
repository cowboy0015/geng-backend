// models/ProcessedEvent.ts
import mongoose from "mongoose";

const ProcessedEventSchema = new mongoose.Schema({
  signature: { type: String, required: true},
  eventType: { type: String, enum: ["launch", "swap"], required: true },
  timestamp: { type: Number, default: () => Date.now() },
});

export const ProcessedEvent = mongoose.model("ProcessedEvent", ProcessedEventSchema);
