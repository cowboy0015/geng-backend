"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const EventStatusSchema = new mongoose_1.default.Schema({
    tx: { type: String, required: true, unique: true }, // 交易hash
    launchEvent: { type: Boolean, default: false }, // 是否已入库
    swapEvent: { type: Boolean, default: false }, // 是否已入库
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});
EventStatusSchema.index({ tx: 1 }, { unique: true });
const EventStatus = mongoose_1.default.model("EventStatus", EventStatusSchema);
exports.default = EventStatus;
//# sourceMappingURL=EventStatus.js.map