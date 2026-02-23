"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProcessedEvent = void 0;
// models/ProcessedEvent.ts
const mongoose_1 = __importDefault(require("mongoose"));
const ProcessedEventSchema = new mongoose_1.default.Schema({
    signature: { type: String, required: true },
    eventType: { type: String, enum: ["launch", "swap"], required: true },
    timestamp: { type: Number, default: () => Date.now() },
});
exports.ProcessedEvent = mongoose_1.default.model("ProcessedEvent", ProcessedEventSchema);
//# sourceMappingURL=ProcessedEvent.js.map