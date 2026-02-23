"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMinitInfo = exports.listenerForEvents = exports.handleSwapEvent = exports.handleLaunchEvent = exports.program = exports.pumpProgramInterface = exports.pumpProgramId = exports.connection = exports.endpoint = exports.commitmentLevel = void 0;
const web3_js_1 = require("@solana/web3.js");
const bs58_1 = __importDefault(require("bs58"));
const anchor_1 = require("@coral-xyz/anchor");
const pumpfun_json_1 = __importDefault(require("./pumpfun.json"));
const nodewallet_1 = __importDefault(require("@coral-xyz/anchor/dist/cjs/nodewallet"));
const anchor = __importStar(require("@coral-xyz/anchor"));
const sockets_1 = require("../sockets");
const Coin_1 = __importDefault(require("../models/Coin"));
const User_1 = __importDefault(require("../models/User"));
const js_1 = require("@metaplex-foundation/js");
const CoinsStatus_1 = __importDefault(require("../models/CoinsStatus"));
const constants_1 = require("../utils/constants");
const spl_token_1 = require("@solana/spl-token");
const raydium_sdk_1 = require("@raydium-io/raydium-sdk");
const createMarket_1 = require("./createMarket");
const solKey_1 = __importDefault(require("../db/solKey"));
const ProcessedEvent_1 = require("../models/ProcessedEvent");
// import {
//   Metadata,
// } from '@metaplex/js';
require('dotenv').config();
exports.commitmentLevel = "processed";
exports.endpoint = process.env.PUBLIC_SOLANA_RPC || (0, web3_js_1.clusterApiUrl)("devnet");
exports.connection = new web3_js_1.Connection(exports.endpoint, exports.commitmentLevel);
// export const connection = new Connection('https://white-aged-glitter.solana-mainnet.quiknode.pro/743d4e1e3949c3127beb7f7815cf2ca9743b43a6/');
const privateKey = bs58_1.default.decode(process.env.PRIVATE_KEY);
exports.pumpProgramId = new web3_js_1.PublicKey(process.env.NEXT_PUBLIC_PROGRAM_ID || "PuMpFun1111111111111111111111111111111111111");
pumpfun_json_1.default.address = exports.pumpProgramId.toString();
exports.pumpProgramInterface = JSON.parse(JSON.stringify(pumpfun_json_1.default));
const adminKeypair = anchor_1.web3.Keypair.fromSecretKey(privateKey);
const adminWallet = new nodewallet_1.default(adminKeypair);
const provider = new anchor_1.AnchorProvider(exports.connection, adminWallet, {
    preflightCommitment: "confirmed",
});
anchor.setProvider(provider);
exports.program = new anchor_1.Program(exports.pumpProgramInterface, provider);
const metaplex = js_1.Metaplex.make(exports.connection);
let token;
// Function to handle `launchEvent`
const handleLaunchEvent = async (event, signature) => {
    console.log("Launch Event received:", event);
    try {
        console.log(event.mint, event.tokenSupply);
        let user = await User_1.default.findOne({ wallet: event.creator });
        if (!user) {
            user = new User_1.default({
                name: event.creator.slice(0, 6),
                wallet: event.creator,
            });
            await user.save();
        }
        const token = await metaplex.nfts().findByMint({ mintAddress: event.mint });
        const progressMcap = ((event.tokenSupply.toNumber() * event.reserveLamport.toNumber()) / event.reserveToken.toNumber() / Math.pow(10, 9)).toFixed(4);
        console.log("progressMcap-->", progressMcap);
        const existCoin = await Coin_1.default.findOne({ token: event.mint });
        if (existCoin) {
            console.log("Coin already exists:", existCoin.token);
            return;
        }
        const newCoin = new Coin_1.default({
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
        });
        const response = await newCoin.save();
        const newCoinStatus = new CoinsStatus_1.default({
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
        });
        await newCoinStatus.save();
        fetch(`http://127.0.0.1:2223/recover/recoverTx?signature=${signature}`);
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
        };
        // 从mysql里查找 token对应的地址，有则删除
        solKey_1.default.delKeyByMint(event.mint.toString())
            .then((res) => {
            console.log("Deleted solKey-->", res);
        })
            .catch((err) => {
            console.log("Delete solKey error-->", err);
        });
        if (sockets_1.io != null)
            sockets_1.io.emit("Swap", newTrade);
    }
    catch (error) {
        console.log("Token create failed", error);
        return "Token create failed";
    }
};
exports.handleLaunchEvent = handleLaunchEvent;
// Function to handle `swapEvent`
const handleSwapEvent = async (event, signature, from) => {
    await sleep(2000);
    const swapProcessed = await ProcessedEvent_1.ProcessedEvent.findOne({ signature: signature, eventType: "swap" });
    if (swapProcessed && from !== 'all') {
        console.log("Swap event already processed for signature:", signature);
        return;
    }
    try {
        const coin = await Coin_1.default.findOne({ token: event.mint.toString() });
        if (!coin) {
            console.log("Coin not found for mint:", event.mint.toString());
            return;
        }
        let user = await User_1.default.findOne({ wallet: event.user });
        // ⚠️ 如果用户不存在，则创建用户
        if (!user) {
            console.log("User not found for wallet, creating:", event.user);
            user = new User_1.default({
                name: event.user.slice(0, 6),
                wallet: event.user,
            });
            await user.save();
        }
        const newTx = {
            holder: user._id, // ✅ 确保 user 存在
            swapDirection: event.direction,
            tokenAmount: event.direction == 0 ? event.amountOut.toNumber() : event.amountIn.toNumber(),
            lamportAmount: event.direction == 1 ? event.amountOut.toNumber() : event.amountIn.toNumber(),
            tx: signature,
            price: event.reserveLamport.toNumber() / event.reserveToken.toNumber(),
            time: event.time ? event.time * 1000 : new Date().getTime() + 40000,
        };
        CoinsStatus_1.default.findOne({ coinId: coin?._id })
            .then((coinStatus) => {
            console.log("Found coinStatus-->", coinStatus.coinId);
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
            coinStatus?.save();
        });
        const tokenSupply = await Coin_1.default.findOne({ token: event.mint }).select('tokenSupply');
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
        };
        const updateCoin = await Coin_1.default.findOneAndUpdate({ token: event.mint }, { tokenReserves: event.reserveToken.toNumber(), lamportReserves: event.reserveLamport.toNumber(), progressMcap: parseFloat(progressMcap) }, { new: true, runValidators: true });
        // console.log("NewTrade-->", updateCoin, newTrade)
        if (sockets_1.io != null && coin.lamportReserves !== 2000000001) {
            console.log("Emitting Swap event-->", newTrade);
            sockets_1.io.emit("Swap", newTrade);
        }
        // if (io != null) {
        //   console.log("Completed-->", event.mint.toString())
        //   io.emit("Completed", { mint: event.mint.toString() })
        //   console.log("emitted")
        // }
        // await sleep(5000);
        // console.log("Migrated")
        // if (io != null) io.emit("Migrated", { mint: event.mint.toString() })
    }
    catch (error) {
        console.log("Swap failed", error);
        return "Swap failed";
    }
};
exports.handleSwapEvent = handleSwapEvent;
// Function to handle `completeEvent`
const handleCompleteEvent = async (event) => {
    console.log("Complete Event received:", event);
    const completedToken = {
        mint: event.mint.toString()
    };
    if (sockets_1.io != null)
        sockets_1.io.emit("Completed", completedToken);
    await sleep(3000);
    await Coin_1.default.findOneAndUpdate({ token: event.mint }, { bondingCurve: true }, { new: true, runValidators: true });
    await handleMigrate(event.mint);
};
// Function to handle `withdrawEvent`
const handleWithdrawEvent = async (event) => {
    console.log("Withdraw Event received:", event);
    // Token migrate to raydium
};
// Function to handle `migrateEvent`
const handleMigrateEvent = async (event) => {
    const migratedToken = {
        mint: event.token.toString()
    };
    if (sockets_1.io != null)
        sockets_1.io.emit("Migrated", migratedToken);
    console.log("Migrate Event received:", event);
};
let eventListenerConnected = false;
const listenerForEvents = async () => {
    console.log("Listening for events...");
    if (eventListenerConnected == true)
        return;
    eventListenerConnected = true;
    // Add listeners for each event
    const launchListenerId = exports.program.addEventListener("launchEvent", (event, slot, signature) => { (0, exports.handleLaunchEvent)(event, signature); });
    const swapListenerId = exports.program.addEventListener("swapEvent", (event, slot, signature) => { (0, exports.handleSwapEvent)(event, signature); });
    const completeListenerId = exports.program.addEventListener("completeEvent", (event, slot, signature) => { handleCompleteEvent(event); });
    const withdrawListenerId = exports.program.addEventListener("withdrawEvent", (event, slot, signature) => { handleWithdrawEvent(event); });
    // @ts-ignore
    const migrateListenerId = exports.program.addEventListener("migrateEvent", (event) => { handleMigrateEvent(event); });
    console.log("Listeners added with IDs:", {
        launch: launchListenerId,
        swap: swapListenerId,
        complete: completeListenerId,
        withdraw: withdrawListenerId,
        migrate: migrateListenerId,
    });
};
exports.listenerForEvents = listenerForEvents;
// Call the listener function to start listening for events
(0, exports.listenerForEvents)().catch(err => {
    console.error("Error setting up listener:", err);
});
const handleMigrate = async (token) => {
    try {
        const configPda = web3_js_1.PublicKey.findProgramAddressSync([Buffer.from("config")], exports.program.programId)[0];
        const configAccount = await exports.program.account.config.fetch(configPda);
        const nonce = web3_js_1.PublicKey.findProgramAddressSync([Buffer.from("amm authority")], constants_1.ammProgram)[1];
        const bondingCurve = web3_js_1.PublicKey.findProgramAddressSync([Buffer.from("bonding_curve"), token.toBytes()], exports.program.programId)[0];
        const globalVault = web3_js_1.PublicKey.findProgramAddressSync([Buffer.from("global")], exports.program.programId)[0];
        const teamWalletAta = (0, spl_token_1.getAssociatedTokenAddressSync)(token, configAccount.teamWallet);
        // const balance = await connection.getTokenAccountBalance(teamWalletAta)
        // console.log("balance > ",  balance)
        const adminAta = (0, spl_token_1.getAssociatedTokenAddressSync)(token, adminWallet.publicKey);
        // const balanceAdmin = await connection.getTokenAccountBalance(adminAta)
        // console.log("balanceAdmin > ",  balanceAdmin)
        const market = await (0, createMarket_1.createMarket)(adminWallet, token, exports.connection);
        const transaction = new web3_js_1.Transaction().add((0, spl_token_1.createAssociatedTokenAccountIdempotentInstruction)(adminWallet.publicKey, // payer
        teamWalletAta, // ata
        adminWallet.publicKey, // owner
        token), (0, spl_token_1.createAssociatedTokenAccountIdempotentInstruction)(adminWallet.publicKey, // payer
        adminAta, // ata
        adminWallet.publicKey, // owner
        token));
        const updateCpIx = web3_js_1.ComputeBudgetProgram.setComputeUnitPrice({ microLamports: 1000000 });
        const updateCuIx = web3_js_1.ComputeBudgetProgram.setComputeUnitLimit({ units: 1000000 });
        const transferFeeTx = await exports.program.methods.transferFee()
            .accounts({
            coinMint: token,
            payer: adminWallet.publicKey,
            teamWallet: configAccount.teamWallet
        }).transaction();
        const migrateIx = await exports.program.methods.migrate(nonce)
            .accounts({
            teamWallet: configAccount.teamWallet,
            ammProgram: constants_1.ammProgram,
            coinMint: token,
            pcMint: spl_token_1.NATIVE_MINT,
            market,
            marketProgram: constants_1.marketProgram,
            payer: adminWallet.publicKey,
            feeDestination: constants_1.feeDestination,
            tokenProgram: raydium_sdk_1.TOKEN_PROGRAM_ID,
            associatedTokenProgram: raydium_sdk_1.ASSOCIATED_TOKEN_PROGRAM_ID,
            systemProgram: web3_js_1.SystemProgram.programId,
            sysvarRent: web3_js_1.SYSVAR_RENT_PUBKEY,
        })
            .transaction();
        transaction.add(updateCpIx, updateCuIx, transferFeeTx, migrateIx);
        transaction.feePayer = adminWallet.publicKey;
        transaction.recentBlockhash = (await exports.connection.getLatestBlockhash()).blockhash;
        const sig = await (0, web3_js_1.sendAndConfirmTransaction)(exports.connection, transaction, [adminKeypair], { skipPreflight: true });
        console.log("migrate-->", sig);
    }
    catch (error) {
        console.log(`An error occurred: ${error.message}`);
        // throw new Error(`An error occurred: ${error.message}`);
    }
};
const getMinitInfo = async (mint) => {
    try {
        const mintPubkey = new web3_js_1.PublicKey(mint);
        const mintAccountInfo = await exports.connection.getParsedAccountInfo(mintPubkey);
        if (mintAccountInfo.value) {
            // @ts-ignore
            const data = mintAccountInfo.value.data;
            console.log("Mint Account Info:", data);
            return data;
        }
        else {
            console.log("No account info found for the provided mint address.");
            return null;
        }
    }
    catch (error) {
        console.error("Error fetching mint account info:", error);
        return null;
    }
};
exports.getMinitInfo = getMinitInfo;
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
//# sourceMappingURL=web3.js.map