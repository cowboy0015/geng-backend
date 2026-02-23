"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// models/CoinStatus.ts
const mongoose_1 = __importDefault(require("mongoose"));
const coinStatusSchema = new mongoose_1.default.Schema({
    coinId: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "Coin", required: true },
    record: [
        {
            holder: {
                type: mongoose_1.default.Schema.Types.ObjectId,
                ref: "User",
                required: true,
            },
            time: { type: Date, default: Date.now },
            tokenAmount: { type: Number, default: 0, required: true },
            lamportAmount: { type: Number, default: 0, required: true },
            swapDirection: { type: Number, default: 0, required: true },
            price: { type: Number, required: true },
            tx: { type: String, required: true },
        },
    ],
});
const CoinStatus = mongoose_1.default.model("CoinStatus", coinStatusSchema);
exports.default = CoinStatus;
// AHiv4HwMzZk17GtM4ePXY5i9eYwnLXT9fRuH99Fgeng
//# sourceMappingURL=CoinsStatus.js.map