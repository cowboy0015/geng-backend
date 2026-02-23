"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recoverLaunch = exports.coinKing = void 0;
const web3_js_1 = require("@solana/web3.js");
const Coin_1 = __importDefault(require("../models/Coin"));
const web3_1 = require("../program/web3");
const sockets_1 = require("../sockets");
const pumpfun_json_1 = __importDefault(require("../program/pumpfun.json"));
const bn_js_1 = __importDefault(require("bn.js"));
// @route   GET /coin/king
// @desc    Get king of hill
// @access  Public
const coinKing = async () => {
    const data = await Coin_1.default.find({})
        .populate({ path: 'creator' })
        .sort({ progressMcap: -1 })
        .limit(1);
    if (sockets_1.io != null)
        sockets_1.io.emit("KingOfHill", data[0]);
};
exports.coinKing = coinKing;
const recoverLaunch = async (req, res) => {
    try {
        let { signature } = req.query;
        if (!signature) {
            signature = req.body.signature;
        }
        if (!signature) {
            return res.status(400).json({ error: "signature is required" });
        }
        // 已存在则跳过
        // 我们会在解析出 mint 后再查重，这里先取 tx
        const tx = await web3_1.connection.getTransaction(signature, {
            commitment: "confirmed",
            maxSupportedTransactionVersion: 0,
        });
        if (!tx)
            return res.status(404).json({ error: "transaction not found" });
        const logs = tx.meta?.logMessages || [];
        // Anchor 事件日志一般包含: "Program log: EVENT: <base64>" 或 "Program data: <base64>"
        // 这里简单扫描 program 执行范围内的 base64 数据，匹配 LaunchEvent 的 discriminator
        const discriminator = pumpfun_json_1.default.events.find((e) => e.name === "LaunchEvent").discriminator;
        const base64Lines = [];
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
        let launchEvent = null;
        const discBytes = Buffer.from(discriminator);
        for (const b64 of base64Lines) {
            try {
                const raw = Buffer.from(b64, "base64");
                if (raw.length < discBytes.length)
                    continue;
                const head = raw.subarray(0, discBytes.length);
                if (!head.equals(discBytes))
                    continue;
                // match; decode fields in order defined by IDL LaunchEvent type
                // fields: creator(pubkey 32), mint(pubkey 32), bonding_curve(32), metadata(32), decimals(u8), token_supply(u64), reserve_lamport(u64), reserve_token(u64)
                let o = discBytes.length;
                const readPubkey = () => {
                    const k = new web3_js_1.PublicKey(raw.subarray(o, o + 32));
                    o += 32;
                    return k;
                };
                const readU8 = () => raw.readUInt8(o++);
                const readU64 = () => {
                    const n = raw.readBigUInt64LE(o);
                    o += 8;
                    return new bn_js_1.default(n.toString());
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
                    time: tx.blockTime ? new Date(tx.blockTime * 1000) : new Date(),
                };
                break;
            }
            catch (e) {
                // skip invalid line
            }
        }
        if (!launchEvent) {
            return res.status(422).json({ error: "LaunchEvent not found in logs" });
        }
        // 防重：如果该 token 已经存在则直接返回
        const existed = await Coin_1.default.findOne({ token: launchEvent.mint.toBase58() });
        if (existed) {
            return res.status(200).json({ message: "exists", token: existed.token });
        }
        console.log("launchEvent", launchEvent);
        await (0, web3_1.handleLaunchEvent)({
            creator: launchEvent.creator,
            mint: launchEvent.mint,
            tokenSupply: launchEvent.tokenSupply,
            reserveLamport: launchEvent.reserveLamport,
            reserveToken: launchEvent.reserveToken,
        }, signature);
        return res.status(200).json({ ok: true, mint: launchEvent.mint.toBase58() });
    }
    catch (err) {
        console.error("recover-launch error", err);
        return res.status(500).json({ error: err.message || "internal error" });
    }
};
exports.recoverLaunch = recoverLaunch;
//# sourceMappingURL=coinController.js.map