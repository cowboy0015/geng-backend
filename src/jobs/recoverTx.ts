// jobs/recoverJob.ts
import cron from "node-cron";
import { Connection, PublicKey } from "@solana/web3.js";
import { recoverLaunchFromLogs, recoverSwapFromLogs } from "../utils/recoverParser";
import { ProcessedEvent } from "../models/ProcessedEvent";
import idl from "../program/pumpfun.json"
import { connection } from "../program/web3";
import { RecoverState } from "../models/RecoverState";

const programId = (idl as any).address as string;

export async function recoverMissedTransaction(sig: string) {
  console.log("[recoverTx] ");
  // 读取上次状态
  let state = await RecoverState.findById("recover_state");
  if (!state) {
    state = await RecoverState.create({ _id: "recover_state" });
  }

  const swapProcessed   = await ProcessedEvent.findOne({ signature: sig, eventType: "swap" });
  const tx = await connection.getTransaction(sig, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  console.log('swapProcessed: ', swapProcessed)
  // ⚠️ 仅在 Launch 成功后再尝试 swap
  if (!swapProcessed) {
    try {
      console.log(new Date(tx.blockTime! * 1000), 'recovering swap for ', sig)
      // @ts-ignore
      await recoverSwapFromLogs(tx, sig);
      state.lastSignature = sig;
      state.lastSlot = tx.slot;
      state.updatedAt = new Date();
      await state.save();
      
    } catch (err) {
      console.error(`[recoverJob] 处理 SwapEvent 失败 (sig=${sig}):`, err);
    }
  }

}


