"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recoverMissedTransaction = recoverMissedTransaction;
const recoverParser_1 = require("../utils/recoverParser");
const ProcessedEvent_1 = require("../models/ProcessedEvent");
const pumpfun_json_1 = __importDefault(require("../program/pumpfun.json"));
const web3_1 = require("../program/web3");
const RecoverState_1 = require("../models/RecoverState");
const programId = pumpfun_json_1.default.address;
async function recoverMissedTransaction(sig) {
    console.log("[recoverTx] ");
    // 读取上次状态
    let state = await RecoverState_1.RecoverState.findById("recover_state");
    if (!state) {
        state = await RecoverState_1.RecoverState.create({ _id: "recover_state" });
    }
    const swapProcessed = await ProcessedEvent_1.ProcessedEvent.findOne({ signature: sig, eventType: "swap" });
    const tx = await web3_1.connection.getTransaction(sig, {
        commitment: "confirmed",
        maxSupportedTransactionVersion: 0,
    });
    console.log('swapProcessed: ', swapProcessed);
    // ⚠️ 仅在 Launch 成功后再尝试 swap
    if (!swapProcessed) {
        try {
            console.log(new Date(tx.blockTime * 1000), 'recovering swap for ', sig);
            // @ts-ignore
            await (0, recoverParser_1.recoverSwapFromLogs)(tx, sig);
            state.lastSignature = sig;
            state.lastSlot = tx.slot;
            state.updatedAt = new Date();
            await state.save();
        }
        catch (err) {
            console.error(`[recoverJob] 处理 SwapEvent 失败 (sig=${sig}):`, err);
        }
    }
}
//# sourceMappingURL=recoverTx.js.map