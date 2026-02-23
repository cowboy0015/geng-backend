// jobs/recoverJob.ts
import cron from "node-cron";
import { Connection, PublicKey } from "@solana/web3.js";
import { recoverLaunchFromLogs, recoverSwapFromLogs } from "../utils/recoverParser";
import { ProcessedEvent } from "../models/ProcessedEvent";
import idl from "../program/pumpfun.json"
import { connection } from "../program/web3";
import { RecoverState } from "../models/RecoverState";

const programId = (idl as any).address as string;

async function recoverMissedTransactions() {

  const currentSlot = await connection.getSlot("confirmed");

  // 读取上次状态
  let state = await RecoverState.findById("recover_state");
  if (!state) {
    state = await RecoverState.create({ _id: "recover_state" });
  }
  const before = undefined; // 最新开始
  const until = state.lastSignature ?? undefined; // 从上次停止点往后查
  const limit = 100; // 一次最多扫描100个slot

  const signatures = new Set<string>();

  try {
    const logs = await connection.getSignaturesForAddress(
      new PublicKey(programId),
      { limit: limit, before, until },
      "confirmed"
    );
    for (const log of logs.reverse()) signatures.add(log.signature);
  } catch(error) {
    // console.error(`[recoverJob] 获取 slot ${slot} 日志失败:`, error);
  }

  const all = Array.from(signatures);
  for (const sig of all) {
    // 先分别检查 launch / swap 是否已处理
    const launchProcessed = await ProcessedEvent.findOne({ signature: sig, eventType: "launch" });
    const swapProcessed   = await ProcessedEvent.findOne({ signature: sig, eventType: "swap" });

    const tx = await connection.getTransaction(sig, {
      commitment: "confirmed",
      maxSupportedTransactionVersion: 0,
    });
    if (!tx) continue;
    if (tx.slot < state.lastSlot) continue;

    // @ts-ignore
    // await recoverLaunchFromLogs(tx, sig);
    // @ts-ignore
    // ⚠️ 按严格顺序执行
    if (!launchProcessed) {
      try {
        // @ts-ignore
        await recoverLaunchFromLogs(tx, sig);
        // await ProcessedEvent.create({
        //   signature: sig,
        //   eventType: "launch",
        //   timestamp: new Date(),
        // });
        
      } catch (err) {
        console.error(`[recoverJob] 处理 LaunchEvent 失败 (sig=${sig}):`, err);
      }
    }

    // ⚠️ 仅在 Launch 成功后再尝试 swap
    if (!swapProcessed) {
      try {
        // @ts-ignore
        await recoverSwapFromLogs(tx, sig);
        // await ProcessedEvent.create({
        //   signature: sig,
        //   eventType: "swap",
        //   timestamp: new Date(),
        // });
      } catch (err) {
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
    await state.save()
  } catch (err) {
    console.error("[recoverJob] 更新 RecoverState 失败:", err);
    return;
  }

}

export function startRecoverJob() {
  // 每分钟执行一次
  cron.schedule("*/3 * * * *", recoverMissedTransactions);
}

