"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// models/Coin.ts
const mongoose_1 = __importDefault(require("mongoose"));
const coinSchema = new mongoose_1.default.Schema({
    creator: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    name: { type: String, required: true },
    ticker: { type: String, required: true },
    description: { type: String },
    token: { type: String, unique: true, required: true },
    tokenSupply: { type: Number, required: true },
    tokenReserves: { type: Number, required: true },
    lamportReserves: { type: Number, required: true },
    url: { type: String, requried: true },
    progressMcap: { type: String, required: true },
    date: { type: Date, default: Date.now },
    bondingCurve: { type: Boolean, default: false },
    reply: { type: Number, default: 0 },
    website: { type: String, default: "" },
    twitter: { type: String, default: "" },
    telegram: { type: String, default: "" },
}, {
    timestamps: true,
});
const Coin = mongoose_1.default.model("Coin", coinSchema);
exports.default = Coin;
//# sourceMappingURL=Coin.js.map