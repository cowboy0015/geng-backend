"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const CoinsStatus_1 = __importDefault(require("../../models/CoinsStatus"));
const Coin_1 = __importDefault(require("../../models/Coin"));
const User_1 = __importDefault(require("../../models/User"));
const chart_1 = require("../../utils/chart");
const router = express_1.default.Router();
router.get("/:contractAdress", async (req, res) => {
    const contractAddress = req.params.contractAdress;
    const coinId = await Coin_1.default.findOne({ token: contractAddress }).select(`_id`);
    if (!coinId)
        return res.status(404).send("Coin id not found");
    try {
        const coinTrade = await CoinsStatus_1.default.findOne({ coinId })
            .populate("coinId")
            .populate("record.holder");
        if (!coinTrade)
            return res.status(404).send("coin status not found");
        coinTrade.record = (0, chart_1.uniqueByTxAndTokenAmount)(coinTrade.record);
        const _lastRecord = coinTrade.record[coinTrade.record.length - 1];
        if (_lastRecord.lamportAmount > 0) {
            _lastRecord.time = new Date(_lastRecord.time.getTime() + 45 * 1000); // 转换为北京时间
        }
        else {
            _lastRecord.time = new Date(_lastRecord.time.getTime() - 45 * 1000); // 转换为北京时间
        }
        coinTrade.record[coinTrade.record.length - 1] = _lastRecord;
        console.log("Found coinTrade-->", coinTrade);
        res.status(200).send(coinTrade);
    }
    catch (error) {
        res.status(500).send(error);
    }
});
// @route   POST /cointrade/signature
// @desc    Stored signature
// @access  Public
router.post("/signature", async (req, res) => {
    console.log("signature-->", req.body.signature);
    try {
        const { signature, token, user } = req.body;
        const coinId = await Coin_1.default.findOne({ token }).select('_id');
        if (!coinId) {
            return res.status(404).json({ message: "Coin not found." });
        }
        const holder = await User_1.default.findOne({ wallet: user }).select('_id');
        if (!holder) {
            return res.status(404).json({ message: "User not found." });
        }
        const updatedCoinStatus = await CoinsStatus_1.default.updateMany({ coinId: coinId, "record.holder": holder, "record.tx": "txId" }, // Match criteria
        { $set: { "record.$[elem].tx": signature } }, // Update the tx field in all matched subdocuments
        {
            arrayFilters: [{ "elem.tx": "txId" }], // Apply the filter to specific array elements
            new: true, // Optional: MongoDB ignores `new` with `updateMany`
        });
        if (!updatedCoinStatus) {
            return res.status(404).json({ message: "No matching record found to update." });
        }
        res.status(200).json({ message: "Transaction updated successfully.", updatedCoinStatus });
    }
    catch (error) {
        console.error("Error updating transaction:", error);
        res.status(500).json({ message: "Internal server error." });
    }
});
exports.default = router;
//# sourceMappingURL=coinTradeRoutes.js.map