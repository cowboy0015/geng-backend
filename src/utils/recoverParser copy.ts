// utils/recoverParser.ts
import { TransactionResponse, PublicKey } from "@solana/web3.js";
import { BN } from "bn.js";
import { handleLaunchEvent, handleSwapEvent } from "../program/web3";

/**
 * 从交易日志中提取并恢复 launchEvent
 */
export async function recoverLaunchFromLogs(tx: TransactionResponse, signature: string) {
  try {
    if (!tx?.meta?.logMessages) return;
    const logLine = tx.meta.logMessages.find((l) => l.includes("Instruction: Launch"));
    console.log('logLine: ', logLine)
    if (!logLine) return;

    const jsonStart = logLine.indexOf("{");
    const jsonEnd = logLine.lastIndexOf("}");
    console.log('jsonStart, jsonEnd: ', jsonStart, jsonEnd)
    if (jsonStart < 0 || jsonEnd <= jsonStart) return;

    const raw = JSON.parse(logLine.slice(jsonStart, jsonEnd + 1));

    // 安全解析 PublicKey
    const normalizeKey = (v: any) => {
      if (!v) return null;
      try {
        return new PublicKey(v);
      } catch {
        return null;
      }
    };

    const event = {
      ...raw,
      creator: normalizeKey(raw.creator),
      mint: normalizeKey(raw.mint),
      tokenSupply: new BN(raw.tokenSupply || 0),
      reserveLamport: new BN(raw.reserveLamport || 0),
      reserveToken: new BN(raw.reserveToken || 0),
    };

    console.log(`[recoverParser] 发现 launchEvent in ${signature}`);
    // await handleLaunchEvent(event, signature);
  } catch (err) {
    console.error("[recoverLaunchFromLogs] 解析失败:", err);
  }
}

/**
 * 从交易日志中提取并恢复 swapEvent
 */
export async function recoverSwapFromLogs(tx: TransactionResponse, signature: string) {
  try {
    if (!tx?.meta?.logMessages) return;
    const logLine = tx.meta.logMessages.find((l) => l.includes("swapEvent"));
    console.log('logLine: ', logLine)
    if (!logLine) return;

    const jsonStart = logLine.indexOf("{");
    const jsonEnd = logLine.lastIndexOf("}");
    if (jsonStart < 0 || jsonEnd <= jsonStart) return;

    const raw = JSON.parse(logLine.slice(jsonStart, jsonEnd + 1));

    const normalizeKey = (v: any) => {
      if (!v) return null;
      try {
        return new PublicKey(v);
      } catch {
        return null;
      }
    };

    const event = {
      ...raw,
      user: normalizeKey(raw.user),
      mint: normalizeKey(raw.mint),
      direction: Number(raw.direction),
      amountIn: new BN(raw.amountIn || 0),
      amountOut: new BN(raw.amountOut || 0),
      reserveLamport: new BN(raw.reserveLamport || 0),
      reserveToken: new BN(raw.reserveToken || 0),
    };
    console.log('event: ', event)

    console.log(`[recoverParser] 发现 swapEvent in ${signature}`);
    // await handleSwapEvent(event, signature);
  } catch (err) {
    console.error("[recoverSwapFromLogs] 解析失败:", err);
  }
}
