import {
  ComputeBudgetProgram,
  Connection,
  PublicKey,
  SYSVAR_RENT_PUBKEY,
  SystemProgram,
  Transaction,
  TransactionResponse,
  clusterApiUrl,
  sendAndConfirmTransaction,
} from '@solana/web3.js';
import base58 from 'bs58';
import { AnchorProvider, Program, web3 } from '@coral-xyz/anchor';
import { Pumpfun } from './pumpfun'
import idl from "./pumpfun.json"
import NodeWallet from '@coral-xyz/anchor/dist/cjs/nodewallet';
import * as anchor from '@coral-xyz/anchor';
import { io } from '../sockets';
import Coin from '../models/Coin';
import User from '../models/User';
import { Metaplex } from '@metaplex-foundation/js';
import CoinStatus from '../models/CoinsStatus';
import { ammProgram, marketProgram, feeDestination, makeTxVersion, SEED_CONFIG } from '../utils/constants';
import { NATIVE_MINT, createAssociatedTokenAccountIdempotentInstruction, getAssociatedTokenAddressSync } from '@solana/spl-token';
import { ASSOCIATED_TOKEN_PROGRAM_ID, buildSimpleTransaction, DEVNET_PROGRAM_ID, MarketV2, TOKEN_PROGRAM_ID } from '@raydium-io/raydium-sdk';
import { BN } from 'bn.js';
import { createMarket } from './createMarket';
import solKey from '../db/solKey';
import { ProcessedEvent } from '../models/ProcessedEvent';
// import {
//   Metadata,
// } from '@metaplex/js';

require('dotenv').config();

export const commitmentLevel = "processed";
export const endpoint = process.env.PUBLIC_SOLANA_RPC || clusterApiUrl("devnet");
export const connection = new Connection(endpoint, commitmentLevel);
// export const connection = new Connection('https://white-aged-glitter.solana-mainnet.quiknode.pro/743d4e1e3949c3127beb7f7815cf2ca9743b43a6/');

const privateKey = base58.decode(process.env.PRIVATE_KEY!);
export const pumpProgramId = new PublicKey(process.env.NEXT_PUBLIC_PROGRAM_ID || "PuMpFun1111111111111111111111111111111111111");
idl.address = pumpProgramId.toString();
export const pumpProgramInterface = JSON.parse(JSON.stringify(idl));

const adminKeypair = web3.Keypair.fromSecretKey(privateKey);
const adminWallet = new NodeWallet(adminKeypair);
const provider = new AnchorProvider(connection, adminWallet, {
  preflightCommitment: "confirmed",
});
anchor.setProvider(provider);
export const program = new Program(
  pumpProgramInterface,
  provider
) as Program<Pumpfun>;


const metaplex = Metaplex.make(connection);
let token: PublicKey;
// Function to handle `launchEvent`
export const handleLaunchEvent = async (event: any, signature: string) => {
  console.log("Launch Event received:", event);
  try {
    console.log(event.mint, event.tokenSupply)
    let user = await User.findOne({ wallet: event.creator })
    if (!user) {
      user = new User({
        name: event.creator.slice(0, 6),
        wallet: event.creator,
      })
      await user.save()
    }
    const token = await metaplex.nfts().findByMint({ mintAddress: event.mint });
    const progressMcap = ((event.tokenSupply.toNumber() * event.reserveLamport.toNumber()) / event.reserveToken.toNumber() / Math.pow(10, 9)).toFixed(4);
    console.log("progressMcap-->", progressMcap)
    const existCoin = await Coin.findOne({ token: event.mint });
    if (existCoin) {
      console.log("Coin already exists:", existCoin.token);
      return;
    }
    const newCoin = new Coin({
      creator: user._id,
      name: token.name,
      ticker: token.symbol,
      description: token.json?.description || token.name,
      token: event.mint,
      tokenSupply: event.tokenSupply.toNumber(),
      tokenReserves: event.reserveToken.toNumber(),
      lamportReserves: event.reserveLamport.toNumber(),
      url: token.json?.image,
      progressMcap: Number(progressMcap),
      bondingCurve: false,
      website: token.json?.website || "",
      twitter: token.json?.twitter || "",
      telegram: token.json?.telegram || "",
      createdAt: event.time ? new Date(event.time * 1000) : new Date()
    })
    const response = await newCoin.save();
    const newCoinStatus = new CoinStatus({
      coinId: response._id,
      record: [
        {
          holder: response.creator,
          tokenAmount: 0,
          lamportAmount: 0,
          swapDirection: 0,
          tx: signature,
          price: event.reserveLamport.toNumber() / event.reserveToken.toNumber(),
          time: event.time ? event.time * 1000 : new Date().getTime(),
        }
      ]
    })
    await newCoinStatus.save();
    fetch(`http://127.0.0.1:2223/recover/recoverTx?signature=${signature}`)

    const newTrade = {
      uerId: user.id,
      coinId: response._id,
      user: event.user || user.name,
      direction: event.direction,
      action: "Created",
      mint: event.mint.toString(),
      reserveLamport: event.reserveLamport.toNumber(),
      reserveToken: event.reserveToken.toNumber(),
      progressMcap: Number(progressMcap),
      name: token.name,
      ticker: token.symbol,
      url: token.json?.image,
      date: event.createdAt || new Date(),
    }
    // 从mysql里查找 token对应的地址，有则删除
    solKey.delKeyByMint(event.mint.toString())
      .then((res) => {
        console.log("Deleted solKey-->", res)
      })
      .catch((err) => {
        console.log("Delete solKey error-->", err)
      });
    if (io != null) io.emit("Swap", newTrade)

  } catch (error) {
    console.log("Token create failed", error);
    return "Token create failed"
  }
};

// Function to handle `swapEvent`
export const handleSwapEvent = async (event: any, signature: string, from?: string) => {
  await sleep(2000);
  const swapProcessed   = await ProcessedEvent.findOne({ signature: signature, eventType: "swap" });
  if (swapProcessed && from !== 'all') {
    console.log("Swap event already processed for signature:", signature);
    return;
  }
  try {
    const coin = await Coin.findOne({ token: event.mint.toString() });
    if (!coin) {
      console.log("Coin not found for mint:", event.mint.toString());
      return;
    }
    let user = await User.findOne({ wallet: event.user });
    
    // ⚠️ 如果用户不存在，则创建用户
    if (!user) {
      console.log("User not found for wallet, creating:", event.user);
      user = new User({
        name: event.user.slice(0, 6),
        wallet: event.user,
      });
      await user.save();
    }

    const newTx = {
      holder: user._id,  // ✅ 确保 user 存在
      swapDirection: event.direction,
      tokenAmount: event.direction == 0 ? event.amountOut.toNumber() : event.amountIn.toNumber(),
      lamportAmount: event.direction == 1 ? event.amountOut.toNumber() : event.amountIn.toNumber(),
      tx: signature,
      price: event.reserveLamport.toNumber() / event.reserveToken.toNumber(),
      time: event.time ? event.time * 1000 : new Date().getTime() + 40000,
    }
    CoinStatus.findOne({ coinId: coin?._id })
      .then((coinStatus) => {
        console.log("Found coinStatus-->", coinStatus.coinId)
        // 🔹 找到插入位置：按 time 排序插入
        let inserted = false;
        for (let i = 0; i < coinStatus.record.length; i++) {
          if (newTx.time + 60 < coinStatus.record[i].time.getTime()) {
            coinStatus.record.splice(i, 0, newTx); // 在旧的前面插入
            inserted = true;
            break;
          }
        }

        if (!inserted) {
          // 比所有记录都新，插到末尾
          coinStatus.record.push(newTx);
        }
        coinStatus?.save()
      })
    const tokenSupply = await Coin.findOne({ token: event.mint }).select('tokenSupply');
    const progressMcap = ((tokenSupply ? tokenSupply.tokenSupply : 0) / event.reserveToken.toNumber() * (event.reserveLamport.toNumber() / Math.pow(10, 9))).toFixed(4);
    const newTrade = {
      userId: user._id,
      coinId: coin.id,
      user: event.user,
      direction: event.direction,
      action: event.direction == 0 ? "Bought" : "Sold",
      mint: event.mint.toString(),
      reserveLamport: event.reserveLamport.toNumber(),
      reserveToken: event.reserveToken.toNumber(),
      progressMcap: Number(progressMcap),
      name: coin.name,
      ticker: coin.ticker,
      url: coin.url,
      date: new Date(),
    }
    const updateCoin = await Coin.findOneAndUpdate(
      { token: event.mint },
      { tokenReserves: event.reserveToken.toNumber(), lamportReserves: event.reserveLamport.toNumber(), progressMcap: parseFloat(progressMcap) },
      { new: true, runValidators: true })
    
    
    
    // console.log("NewTrade-->", updateCoin, newTrade)
    if (io != null && coin.lamportReserves !== 2000000001) {
      console.log("Emitting Swap event-->", newTrade)
      io.emit("Swap", newTrade)
    }
    // if (io != null) {
    //   console.log("Completed-->", event.mint.toString())
    //   io.emit("Completed", { mint: event.mint.toString() })
    //   console.log("emitted")
    // }
    // await sleep(5000);
    // console.log("Migrated")
    // if (io != null) io.emit("Migrated", { mint: event.mint.toString() })
  } catch (error) {
    console.log("Swap failed", error);
    return "Swap failed"
  }
};

// Function to handle `completeEvent`
const handleCompleteEvent = async (event: any) => {
  console.log("Complete Event received:", event);
  const completedToken = {
    mint: event.mint.toString()
  }
  if (io != null) io.emit("Completed", completedToken)
  await sleep(3000);
  await Coin.findOneAndUpdate(
    { token: event.mint },
    { bondingCurve: true },
    { new: true, runValidators: true })
  await handleMigrate(event.mint)
};

// Function to handle `withdrawEvent`
const handleWithdrawEvent = async (event: any) => {
  console.log("Withdraw Event received:", event);
  // Token migrate to raydium

};

// Function to handle `migrateEvent`
const handleMigrateEvent = async (event: any) => {
  const migratedToken = {
    mint: event.token.toString()
  }
  if (io != null) io.emit("Migrated", migratedToken)
  console.log("Migrate Event received:", event);
};

let eventListenerConnected: boolean = false;

export const listenerForEvents = async () => {

  console.log("Listening for events...");
  if (eventListenerConnected == true) return;
  eventListenerConnected = true
  // Add listeners for each event
  const launchListenerId = program.addEventListener("launchEvent", (event, slot, signature) => { handleLaunchEvent(event, signature) });
  const swapListenerId = program.addEventListener("swapEvent", (event, slot, signature) => { handleSwapEvent(event, signature) });
  const completeListenerId = program.addEventListener("completeEvent", (event, slot, signature) => { handleCompleteEvent(event) });
  const withdrawListenerId = program.addEventListener("withdrawEvent", (event, slot, signature) => { handleWithdrawEvent(event) });
  // @ts-ignore
  const migrateListenerId = program.addEventListener("migrateEvent", (event) => { handleMigrateEvent(event) });
  console.log("Listeners added with IDs:", {
    launch: launchListenerId,
    swap: swapListenerId,
    complete: completeListenerId,
    withdraw: withdrawListenerId,
    migrate: migrateListenerId,
  });
};

// Call the listener function to start listening for events
listenerForEvents().catch(err => {
  console.error("Error setting up listener:", err);
});

const handleMigrate = async (token: PublicKey) => {
  try {
    const configPda = PublicKey.findProgramAddressSync(
      [Buffer.from("config")],
      program.programId
    )[0];
    const configAccount = await program.account.config.fetch(configPda);
    const nonce = PublicKey.findProgramAddressSync(
      [Buffer.from("amm authority")],
      ammProgram
    )[1];
    const bondingCurve = PublicKey.findProgramAddressSync(
      [Buffer.from("bonding_curve"), token.toBytes()],
      program.programId
    )[0];
    const globalVault = PublicKey.findProgramAddressSync(
      [Buffer.from("global")],
      program.programId
    )[0];


    const teamWalletAta = getAssociatedTokenAddressSync(token, configAccount.teamWallet)
    // const balance = await connection.getTokenAccountBalance(teamWalletAta)
    // console.log("balance > ",  balance)
    const adminAta = getAssociatedTokenAddressSync(token, adminWallet.publicKey)
    // const balanceAdmin = await connection.getTokenAccountBalance(adminAta)
    // console.log("balanceAdmin > ",  balanceAdmin)

    const market = await createMarket(adminWallet, token, connection);

    const transaction = new Transaction().add(
      createAssociatedTokenAccountIdempotentInstruction(
        adminWallet.publicKey, // payer
        teamWalletAta, // ata
        adminWallet.publicKey, // owner
        token, // mint
      ),
      createAssociatedTokenAccountIdempotentInstruction(
        adminWallet.publicKey, // payer
        adminAta, // ata
        adminWallet.publicKey, // owner
        token, // mint
      )
    );
    const updateCpIx = ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1_000_000 });
    const updateCuIx = ComputeBudgetProgram.setComputeUnitLimit({ units: 1000_000 });
    const transferFeeTx = await program.methods.transferFee()
      .accounts({
        coinMint: token,
        payer: adminWallet.publicKey,
        teamWallet: configAccount.teamWallet
      }).transaction();
    const migrateIx = await program.methods.migrate(nonce)
      .accounts({
        teamWallet: configAccount.teamWallet,
        ammProgram,
        coinMint: token,
        pcMint: NATIVE_MINT,
        market,
        marketProgram,
        payer: adminWallet.publicKey,
        feeDestination,
        tokenProgram: TOKEN_PROGRAM_ID,
        associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
        sysvarRent: SYSVAR_RENT_PUBKEY,
      })
      .transaction()
    transaction.add(updateCpIx, updateCuIx, transferFeeTx, migrateIx);
    transaction.feePayer = adminWallet.publicKey;
    transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
    const sig = await sendAndConfirmTransaction(connection, transaction, [adminKeypair], { skipPreflight: true })
    console.log("migrate-->", sig)
  } catch (error) {
    console.log(`An error occurred: ${error.message}`)
    // throw new Error(`An error occurred: ${error.message}`);
  }

}

export const getMinitInfo = async (mint: string) => {
  try {
    const mintPubkey = new PublicKey(mint);
    const mintAccountInfo = await connection.getParsedAccountInfo(mintPubkey);
    if (mintAccountInfo.value) {
      // @ts-ignore
      const data = mintAccountInfo.value.data;
      console.log("Mint Account Info:", data);
      return data;
    } else {
      console.log("No account info found for the provided mint address.");
      return null;
    }
  } catch (error) {
    console.error("Error fetching mint account info:", error);
    return null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export interface CoinInfo {
  creator: string;
  name: string;
  ticker: string;
  url: string;
  description?: string;
  token: string;
  tokenReserves: number;
  lamportReserves: number;
  marketcap: number;
  presale?: number;
  decimals: number;
}

export type CoinInfoRequest = Omit<
  CoinInfo,
  "tokenReserves" | "lamportReserves" | "marketcap"
> & { tx: string; tokenReserves: number; lamportReserves: number };

export interface ResultType {
  tx: string;
  mint: string;
  user: string;
  swapDirection: number;
  lamportAmount: number;
  tokenAmount: number;
  tokenReserves: number;
  lamportReserves: number;
}
