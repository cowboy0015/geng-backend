import mongoose from "mongoose";

const EventStatusSchema = new mongoose.Schema({
  tx: { type: String, required: true, unique: true }, // 交易hash
  launchEvent: { type: Boolean, default: false },      // 是否已入库
  swapEvent: { type: Boolean, default: false },        // 是否已入库
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

EventStatusSchema.index({ tx: 1 }, { unique: true });

const EventStatus = mongoose.model("EventStatus", EventStatusSchema);
export default EventStatus;