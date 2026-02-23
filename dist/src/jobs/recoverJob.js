"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startRecoverJob = startRecoverJob;
// jobs/recoverJob.ts
const node_cron_1 = __importDefault(require("node-cron"));
const web3_js_1 = require("@solana/web3.js");
const recoverParser_1 = require("../utils/recoverParser");
const ProcessedEvent_1 = require("../models/ProcessedEvent");
const pumpfun_json_1 = __importDefault(require("../program/pumpfun.json"));
const web3_1 = require("../program/web3");
const RecoverState_1 = require("../models/RecoverState");
const programId = pumpfun_json_1.default.address;
async function recoverMissedTransactions() {
    const currentSlot = await web3_1.connection.getSlot("confirmed");
    // 读取上次状态
    let state = await RecoverState_1.RecoverState.findById("recover_state");
    if (!state) {
        state = await RecoverState_1.RecoverState.create({ _id: "recover_state" });
    }
    const before = undefined; // 最新开始
    const until = state.lastSignature ?? undefined; // 从上次停止点往后查
    const limit = 100; // 一次最多扫描100个slot
    const signatures = new Set();
    try {
        const logs = await web3_1.connection.getSignaturesForAddress(new web3_js_1.PublicKey(programId), { limit: limit, before, until }, "confirmed");
        for (const log of logs.reverse())
            signatures.add(log.signature);
    }
    catch (error) {
        // console.error(`[recoverJob] 获取 slot ${slot} 日志失败:`, error);
    }
    const all = Array.from(signatures);
    for (const sig of all) {
        // 先分别检查 launch / swap 是否已处理
        const launchProcessed = await ProcessedEvent_1.ProcessedEvent.findOne({ signature: sig, eventType: "launch" });
        const swapProcessed = await ProcessedEvent_1.ProcessedEvent.findOne({ signature: sig, eventType: "swap" });
        const tx = await web3_1.connection.getTransaction(sig, {
            commitment: "confirmed",
            maxSupportedTransactionVersion: 0,
        });
        if (!tx)
            continue;
        if (tx.slot < state.lastSlot)
            continue;
        // @ts-ignore
        // await recoverLaunchFromLogs(tx, sig);
        // @ts-ignore
        // ⚠️ 按严格顺序执行
        if (!launchProcessed) {
            try {
                // @ts-ignore
                await (0, recoverParser_1.recoverLaunchFromLogs)(tx, sig);
                // await ProcessedEvent.create({
                //   signature: sig,
                //   eventType: "launch",
                //   timestamp: new Date(),
                // });
            }
            catch (err) {
                console.error(`[recoverJob] 处理 LaunchEvent 失败 (sig=${sig}):`, err);
            }
        }
        // ⚠️ 仅在 Launch 成功后再尝试 swap
        if (!swapProcessed) {
            try {
                // @ts-ignore
                await (0, recoverParser_1.recoverSwapFromLogs)(tx, sig);
                // await ProcessedEvent.create({
                //   signature: sig,
                //   eventType: "swap",
                //   timestamp: new Date(),
                // });
            }
            catch (err) {
                console.error(`[recoverJob] 处理 SwapEvent 失败 (sig=${sig}):`, err);
            }
        }
    }
    try {
        if (all.length === 0) {
            console.log("[recoverJob] 本次扫描无新交易");
            return; // 无新交易，跳过更新 
        }
        // 更新状态（最新的最后一个 signature）
        const newest = all[all.length - 1];
        state.lastSignature = newest;
        state.lastSlot = currentSlot;
        state.updatedAt = new Date();
        await state.save();
    }
    catch (err) {
        console.error("[recoverJob] 更新 RecoverState 失败:", err);
        return;
    }
}
function startRecoverJob() {
    // 每分钟执行一次
    node_cron_1.default.schedule("*/3 * * * *", recoverMissedTransactions);
}
//# sourceMappingURL=recoverJob.js.map