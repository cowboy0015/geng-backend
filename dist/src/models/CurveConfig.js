"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// models/User.ts
const mongoose_1 = __importDefault(require("mongoose"));
const curveConfigSchema = new mongoose_1.default.Schema({
    curveLimit: { type: Number, required: true }
});
const CurveConfig = mongoose_1.default.model('CurveConfig', curveConfigSchema);
exports.default = CurveConfig;
//# sourceMappingURL=CurveConfig.js.map