// utils/recoverParser.ts
import { TransactionResponse, PublicKey } from "@solana/web3.js";
import { BN } from "bn.js";
import idl from "../program/pumpfun.json";
import { handleLaunchEvent, handleSwapEvent } from "../program/web3";
import { ProcessedEvent } from "../models/ProcessedEvent";

/**
 * 从交易日志中提取并恢复 launchEvent
 */
export async function recoverLaunchFromLogs(tx: TransactionResponse, signature: string) {
  try {
    if (!tx?.meta?.logMessages) return;
    const logLine = tx.meta.logMessages.find((l) => l.includes("Instruction: Launch"));
    if (!logLine) return;

    const logs = tx.meta?.logMessages || [];
    // Anchor 事件日志一般包含: "Program log: EVENT: <base64>" 或 "Program data: <base64>"
    // 这里简单扫描 program 执行范围内的 base64 数据，匹配 LaunchEvent 的 discriminator
    const discriminator: number[] = (idl as any).events.find((e: any) => e.name === "LaunchEvent").discriminator;

    const base64Lines: string[] = [];
    for (const line of logs) {
      // 只选择当前 program 的数据日志
      if (line.startsWith("Program data:") || line.startsWith("Program log: ")) {
        const idx = line.indexOf(": ");
        if (idx !== -1) {
          const payload = line.substring(idx + 2).trim();
          // 只保留可能是 base64 的片段
          if (/^[A-Za-z0-9+/=]+$/.test(payload)) {
            base64Lines.push(payload);
          }
        }
      }
    }
    let launchEvent: any | null = null;
    const discBytes = Buffer.from(discriminator);
    for (const b64 of base64Lines) {
      try {
        const raw = Buffer.from(b64, "base64");
        if (raw.length < discBytes.length) continue;
        const head = raw.subarray(0, discBytes.length);
        if (!head.equals(discBytes)) continue;
        let o = discBytes.length;
        const readPubkey = () => {
          const k = new PublicKey(raw.subarray(o, o + 32));
          o += 32;
          return k;
        };
        const readU8 = () => raw.readUInt8(o++);
        const readU64 = () => {
          const n = raw.readBigUInt64LE(o);
          o += 8;
          return new BN(n.toString());
        };

        const creator = readPubkey();
        const mint = readPubkey();
        const bondingCurve = readPubkey();
        const metadata = readPubkey();
        const decimals = readU8();
        const tokenSupply = readU64();
        const reserveLamport = readU64();
        const reserveToken = readU64();

        launchEvent = {
          creator: creator.toBase58(),
          mint,
          bondingCurve: bondingCurve.toBase58(),
          metadata: metadata.toBase58(),
          decimals,
          tokenSupply,
          reserveLamport,
          reserveToken,
          time: tx.blockTime || Math.floor(Date.now() / 1000),
        };
        break;
      } catch (e) {
        // skip invalid line
      }
    }

    if (launchEvent) {
      await handleLaunchEvent(launchEvent, signature);
      try {
        await ProcessedEvent.create({
          signature,
          eventType: "launch",
          timestamp: new Date(),
        });
      } catch (e) {
        if (e.code !== 11000) {
          console.error(`[recoverParser] 写入 ProcessedEvent 出错:`, e);
        }
      }
    }
  } catch (err) {
    console.error("[recoverLaunchFromLogs] 解析失败:", err);
  }
}

/**
 * 从交易日志中提取并恢复 swapEvent
 */
export async function recoverSwapFromLogs(tx: TransactionResponse, signature: string, from: string) {
  try {
    if (!tx?.meta?.logMessages) return;
    const logLine = tx.meta.logMessages.find((l) => l.includes("Instruction: Swap"));
    if (!logLine) return;

    const logs = tx.meta?.logMessages || [];
    // Anchor 事件日志一般包含: "Program log: EVENT: <base64>" 或 "Program data: <base64>"
    // 这里简单扫描 program 执行范围内的 base64 数据，匹配 LaunchEvent 的 discriminator
    const discriminator: number[] = (idl as any).events.find((e: any) => e.name === "SwapEvent").discriminator;

    const base64Lines: string[] = [];
    for (const line of logs) {
      // 只选择当前 program 的数据日志
      if (line.startsWith("Program data:") || line.startsWith("Program log: ")) {
        const idx = line.indexOf(": ");
        if (idx !== -1) {
          const payload = line.substring(idx + 2).trim();
          // 只保留可能是 base64 的片段
          if (/^[A-Za-z0-9+/=]+$/.test(payload)) {
            base64Lines.push(payload);
          }
        }
      }
    }
    let swapEvent: any | null = null;
    const discBytes = Buffer.from(discriminator);
    for (const b64 of base64Lines) {
      try {
        const raw = Buffer.from(b64, "base64");
        if (raw.length < discBytes.length) continue;
        const head = raw.subarray(0, discBytes.length);
        if (!head.equals(discBytes)) continue;
        let offset = 8;
        const logData = raw
        const user = new PublicKey(logData.slice(offset, offset + 32)); offset += 32;
        const mint = new PublicKey(logData.slice(offset, offset + 32)); offset += 32;
        const bonding_curve = new PublicKey(logData.slice(offset, offset + 32)); offset += 32;
        const amount_in = logData.readBigUInt64LE(offset); offset += 8;
        const direction = logData.readUInt8(offset); offset += 1;
        const minimum_receive_amount = logData.readBigUInt64LE(offset); offset += 8;
        const amount_out = logData.readBigUInt64LE(offset); offset += 8;
        const reserve_lamport = logData.readBigUInt64LE(offset); offset += 8;
        const reserve_token = logData.readBigUInt64LE(offset); offset += 8;

        swapEvent = {
          user: user.toBase58(),
          mint: mint.toBase58(),
          bondingCurve: bonding_curve.toBase58(),
          amountIn: new BN(amount_in.toString()),
          direction,
          minimumReceiveAmount: new BN(minimum_receive_amount.toString()),
          amountOut: new BN(amount_out.toString()),
          reserveLamport: new BN(reserve_lamport.toString()),
          reserveToken: new BN(reserve_token.toString()),
          time: tx.blockTime || Math.floor(Date.now() / 1000),
        };
        break;
      } catch (e) {
        console.log(e)
        // skip invalid line
      }
    }

    // 处理 swapEvent
    if (swapEvent) {
      await handleSwapEvent(swapEvent, signature, from);
      try {
        await ProcessedEvent.create({
          signature,
          eventType: "swap",
          timestamp: new Date(),
        });
      } catch (e) {
        if (e.code !== 11000) {
          console.error(`[recoverParser] 写入 ProcessedEvent 出错:`, e);
        }
      }
    }
  } catch (err) {
    console.error("[recoverSwapFromLogs] 解析失败:", err);
  }
}
