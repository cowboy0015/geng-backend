"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recoverLaunchFromLogs = recoverLaunchFromLogs;
exports.recoverSwapFromLogs = recoverSwapFromLogs;
// utils/recoverParser.ts
const web3_js_1 = require("@solana/web3.js");
const bn_js_1 = require("bn.js");
/**
 * 从交易日志中提取并恢复 launchEvent
 */
async function recoverLaunchFromLogs(tx, signature) {
    try {
        if (!tx?.meta?.logMessages)
            return;
        const logLine = tx.meta.logMessages.find((l) => l.includes("Instruction: Launch"));
        console.log('logLine: ', logLine);
        if (!logLine)
            return;
        const jsonStart = logLine.indexOf("{");
        const jsonEnd = logLine.lastIndexOf("}");
        console.log('jsonStart, jsonEnd: ', jsonStart, jsonEnd);
        if (jsonStart < 0 || jsonEnd <= jsonStart)
            return;
        const raw = JSON.parse(logLine.slice(jsonStart, jsonEnd + 1));
        // 安全解析 PublicKey
        const normalizeKey = (v) => {
            if (!v)
                return null;
            try {
                return new web3_js_1.PublicKey(v);
            }
            catch {
                return null;
            }
        };
        const event = {
            ...raw,
            creator: normalizeKey(raw.creator),
            mint: normalizeKey(raw.mint),
            tokenSupply: new bn_js_1.BN(raw.tokenSupply || 0),
            reserveLamport: new bn_js_1.BN(raw.reserveLamport || 0),
            reserveToken: new bn_js_1.BN(raw.reserveToken || 0),
        };
        console.log(`[recoverParser] 发现 launchEvent in ${signature}`);
        // await handleLaunchEvent(event, signature);
    }
    catch (err) {
        console.error("[recoverLaunchFromLogs] 解析失败:", err);
    }
}
/**
 * 从交易日志中提取并恢复 swapEvent
 */
async function recoverSwapFromLogs(tx, signature) {
    try {
        if (!tx?.meta?.logMessages)
            return;
        const logLine = tx.meta.logMessages.find((l) => l.includes("swapEvent"));
        console.log('logLine: ', logLine);
        if (!logLine)
            return;
        const jsonStart = logLine.indexOf("{");
        const jsonEnd = logLine.lastIndexOf("}");
        if (jsonStart < 0 || jsonEnd <= jsonStart)
            return;
        const raw = JSON.parse(logLine.slice(jsonStart, jsonEnd + 1));
        const normalizeKey = (v) => {
            if (!v)
                return null;
            try {
                return new web3_js_1.PublicKey(v);
            }
            catch {
                return null;
            }
        };
        const event = {
            ...raw,
            user: normalizeKey(raw.user),
            mint: normalizeKey(raw.mint),
            direction: Number(raw.direction),
            amountIn: new bn_js_1.BN(raw.amountIn || 0),
            amountOut: new bn_js_1.BN(raw.amountOut || 0),
            reserveLamport: new bn_js_1.BN(raw.reserveLamport || 0),
            reserveToken: new bn_js_1.BN(raw.reserveToken || 0),
        };
        console.log('event: ', event);
        console.log(`[recoverParser] 发现 swapEvent in ${signature}`);
        // await handleSwapEvent(event, signature);
    }
    catch (err) {
        console.error("[recoverSwapFromLogs] 解析失败:", err);
    }
}
//# sourceMappingURL=recoverParser%20copy.js.map