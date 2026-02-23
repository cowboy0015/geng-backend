"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecoverState = void 0;
// models/RecoverState.ts
const mongoose_1 = __importDefault(require("mongoose"));
const recoverStateSchema = new mongoose_1.default.Schema({
    _id: { type: String, default: "recover_state" }, // 固定唯一
    lastSignature: { type: String, default: null },
    lastSlot: { type: Number, default: 0 },
    updatedAt: { type: Date, default: Date.now },
});
exports.RecoverState = mongoose_1.default.model("RecoverState", recoverStateSchema);
//# sourceMappingURL=RecoverState.js.map