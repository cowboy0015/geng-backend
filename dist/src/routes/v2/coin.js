"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const Coin_1 = __importDefault(require("../../models/Coin"));
const web3_js_1 = require("@solana/web3.js");
const coinController_1 = require("../../controller/coinController");
const User_1 = __importDefault(require("../../models/User"));
const web3_1 = require("../../program/web3");
const pumpfun_json_1 = __importDefault(require("../../program/pumpfun.json"));
const bn_js_1 = require("bn.js");
const web3_2 = require("../../program/web3");
const recoverParser_1 = require("../../utils/recoverParser");
const crypto_1 = require("../../utils/crypto");
const tord_1 = require("./tord");
const TokenService_1 = require("../../service/TokenService");
const router = express_1.default.Router();
// @route   GET /coin/
// @desc    Get all created coins
// @access  Public
/**
 * 1. 代币名称或符号
 * 2. 某个时间段内的代币交易量
 * 3. 最新有回复的代币
 * 4. 代币创建时间
 * 5. 市值排行查询
 * 6. 每页查询数量
 */
router.get('/', async (req, res) => {
    const coins = await Coin_1.default.find({}).populate('creator');
    return res.status(200).send(coins);
});
router.get('/get/by/mints', async (req, res) => {
    const { ids } = req.query;
    if (!ids) {
        return res.status(400).json({ error: "ids is required" });
    }
    const idList = ids.split(',');
    const coins = await Coin_1.default.find({ token: { $in: idList } }).populate('creator');
    if (coins[0] == null) {
        return res.status(404).json({ error: "Coin not found" });
    }
    const _coin = coins.map(coin => (0, tord_1.tord)(coin));
    return res.status(200).send({
        id: (0, crypto_1.generateUUID)(),
        success: true,
        data: {
            rows: _coin
        }
    });
});
// @route   GET /coin/list
// @desc    Get coins with filters, sorting, pagination
// @access  Public
router.get('/get/list', async (req, res) => {
    try {
        const { search, // 代币名称或符号
        sortBy, // 排序字段
        sortOrder, // 排序方向
        page = 1, // 页码，默认为1
        limit = 10 // 每页数量，默认为10
         } = req.query;
        // 构建查询条件
        const query = {};
        // 1. 代币名称或符号查询
        const regexSearch = `.*${search}.*`;
        if (search) {
            query.$or = [
                { name: { $regex: regexSearch, $options: 'i' } },
                { ticker: { $regex: regexSearch, $options: 'i' } },
                { token: { $regex: regexSearch, $options: 'i' } },
            ];
        }
        // 构建排序条件
        let sort = {};
        // 根据不同的排序字段设置排序
        if (sortBy === 'createdAt') {
            // 按创建时间排序
            sort.createdAt = sortOrder === 'desc' ? 1 : -1;
        }
        else if (sortBy === 'updatedAt') {
            // 按最后回复时间排序
            sort.reply = sortOrder === 'desc' ? 1 : -1;
            sort.updatedAt = sortOrder === 'desc' ? 1 : -1;
        }
        else if (sortBy === 'marketCap') {
            // 按市值排序
            sort.progressMcap = sortOrder === 'desc' ? 1 : -1;
        }
        else {
            // 默认按创建时间降序
            sort.createdAt = -1;
        }
        // 6. 分页
        const skip = (Number(page) - 1) * Number(limit);
        const limitNum = Number(limit);
        if (sortBy === 'marketCap') {
            // 按市值排序：先把字符串转成数字字段 progressMcapNum，再排序、分页、关联 creator
            const pipeline = [
                { $match: query },
                { $addFields: { progressMcapNum: { $toDouble: '$progressMcap' } } },
                { $sort: { progressMcapNum: sortOrder === 'desc' ? 1 : -1 } },
                { $skip: skip },
                { $limit: limitNum },
                {
                    $lookup: {
                        from: 'users',
                        localField: 'creator',
                        foreignField: '_id',
                        as: 'creator'
                    }
                },
                { $unwind: '$creator' },
                { $project: { progressMcapNum: 0 } } // 不返回临时字段
            ];
            const coins = await Coin_1.default.aggregate(pipeline);
            const total = await Coin_1.default.countDocuments(query);
            return res.status(200).json({
                coins,
                pagination: {
                    total,
                    page: Number(page),
                    limit: limitNum,
                    totalPages: Math.ceil(total / limitNum)
                }
            });
        }
        // 执行查询
        const coins = await Coin_1.default.find(query)
            .populate('creator')
            .sort(sort)
            .limit(Number(limit))
            .skip(skip);
        // 获取总记录数
        const total = await Coin_1.default.countDocuments(query);
        return res.status(200).json({
            id: (0, crypto_1.generateUUID)(),
            success: true,
            data: {
                rows: coins.map(coin => (0, tord_1.tord)(coin))
            },
            nextPageId: (0, crypto_1.generateUUID)()
        });
    }
    catch (error) {
        console.error('Error fetching coins:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
router.get('/get/random/index-left-mint', async (req, res) => {
    try {
        // 构建查询条件
        const token = process.env.TOP_HOT_MINT;
        // 1. 代币名称或符号查询
        Coin_1.default.findOne({ token })
            .then((t) => res.status(200).send((0, tord_1.tord)(t)))
            .catch((err) => res.status(400).send(err));
    }
    catch (error) {
        console.error('Error fetching coins:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
});
router.post('/king', async (req, res) => {
    const data = (0, coinController_1.coinKing)();
});
// @route   GET /coin/:contractactAddress
// @desc    Get coins created by userID
// @access  Public
router.get("/:contractAddress", async (req, res) => {
    const contractAddress = req.params.contractAddress;
    Coin_1.default.findOne({ token: contractAddress })
        .populate("creator")
        .then((users) => res.status(200).send(users))
        .catch((err) => res.status(400).json("Nothing"));
});
// @route   GET /coin/user/:userAddress
// @desc    Get coins created by userAddress
// @access  Public
router.get("/get/by/user", async (req, res) => {
    const { wallet } = req.query;
    const creator = await User_1.default.findOne({ wallet: wallet });
    const _coinList = await Coin_1.default.find({ creator })
        .populate("creator");
    return res.status(200).send({
        id: (0, crypto_1.generateUUID)(),
        success: true,
        data: {
            rows: _coinList.map(coin => (0, tord_1.tord)(coin))
        }
    });
});
// @route   GET /coin/user/:contractAddress
// @desc    Get coin created by contractAddress
// @access  Public
router.get("/token/:contractAddress", (req, res) => {
    const token = req.params.contractAddress;
    Coin_1.default.findOne({ token })
        .then((t) => res.status(200).send(t))
        .catch((err) => res.status(400).send(err));
});
/**
 * 这个接口用于验证用户token，获取交易签名
 * 还有个邀请码，用于以后作用
 *
 */
router.post("/check-launch", async (req, res) => {
    const { token, referralCode, txId } = req.body;
    // 验证必需字段
    if (!token) {
        return res.status(400).json({
            error: "Missing required field: token"
        });
    }
    // 验证token
    const { isValid, user, error } = await TokenService_1.TokenService.verifyToken(token);
    if (!isValid) {
        return res.status(401).json({ error: error || "Invalid or expired token" });
    }
    // token验证通过，将用户信息和邀请码附加到请求对象
    req.body.signature = txId;
    req.user = user;
    req.referralCode = referralCode || null;
    return res.status(200).json({ ok: true });
    // 执行原有逻辑
    // return await recoverLaunch(req, res);
});
router.get("/recover/swap", async (req, res) => {
    try {
        const { signature } = req.query;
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
        // 解析 Anchor 事件：先找到 programId 日志片段，然后用 IDL discriminator 辅助定位
        const programId = pumpfun_json_1.default.address;
        const logs = tx.meta?.logMessages || [];
        // Anchor 事件日志一般包含: "Program log: EVENT: <base64>" 或 "Program data: <base64>"
        // 这里简单扫描 program 执行范围内的 base64 数据，匹配 LaunchEvent 的 discriminator
        const discriminator = pumpfun_json_1.default.events.find((e) => e.name === "SwapEvent").discriminator;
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
        console.log(base64Lines);
        let swapEvent = null;
        const discBytes = Buffer.from(discriminator);
        for (const b64 of base64Lines) {
            try {
                const raw = Buffer.from(b64, "base64");
                if (raw.length < discBytes.length)
                    continue;
                const head = raw.subarray(0, discBytes.length);
                if (!head.equals(discBytes))
                    continue;
                let offset = 8;
                const logData = raw;
                const user = new web3_js_1.PublicKey(logData.slice(offset, offset + 32));
                offset += 32;
                const mint = new web3_js_1.PublicKey(logData.slice(offset, offset + 32));
                offset += 32;
                const bonding_curve = new web3_js_1.PublicKey(logData.slice(offset, offset + 32));
                offset += 32;
                const amount_in = logData.readBigUInt64LE(offset);
                offset += 8;
                const direction = logData.readUInt8(offset);
                offset += 1;
                const minimum_receive_amount = logData.readBigUInt64LE(offset);
                offset += 8;
                const amount_out = logData.readBigUInt64LE(offset);
                offset += 8;
                const reserve_lamport = logData.readBigUInt64LE(offset);
                offset += 8;
                const reserve_token = logData.readBigUInt64LE(offset);
                offset += 8;
                swapEvent = {
                    user: user.toBase58(),
                    mint: mint.toBase58(),
                    bonding_curve: bonding_curve.toBase58(),
                    amount_in: new bn_js_1.BN(amount_in.toString()),
                    direction,
                    minimum_receive_amount: new bn_js_1.BN(minimum_receive_amount.toString()),
                    amount_out: new bn_js_1.BN(amount_out.toString()),
                    reserve_lamport: new bn_js_1.BN(reserve_lamport.toString()),
                    reserve_token: new bn_js_1.BN(reserve_token.toString()),
                    time: tx.blockTime || Math.floor(Date.now() / 1000),
                };
                break;
            }
            catch (e) {
                console.log(e);
                // skip invalid line
            }
        }
        if (!swapEvent) {
            return res.status(422).json({ error: "LaunchEvent not found in logs" });
        }
        console.log("swapEvent", swapEvent);
        // return res.status(200).json({message: 'ok'})
        await (0, web3_2.handleSwapEvent)({
            mint: swapEvent.mint,
            user: swapEvent.user,
            direction: swapEvent.direction,
            amountOut: swapEvent.amount_out,
            amountIn: swapEvent.amount_in,
            reserveLamport: swapEvent.reserve_lamport,
            reserveToken: swapEvent.reserve_token,
        }, signature);
        return res.status(200).json({ ok: true, mint: swapEvent.mint });
    }
    catch (err) {
        console.error("recover-launch error", err);
        return res.status(500).json({ error: err.message || "internal error" });
    }
});
/**
 * /recover/tx?signature=xxxx
 * 同时恢复 LaunchEvent 与 SwapEvent
 */
router.get("/recover/tx", async (req, res) => {
    try {
        const { signature } = req.query;
        if (!signature)
            return res.status(400).json({ error: "signature required" });
        const tx = await web3_1.connection.getTransaction(signature, {
            commitment: "confirmed",
            maxSupportedTransactionVersion: 0,
        });
        if (!tx)
            return res.status(404).json({ error: "tx not found" });
        const results = [];
        // @ts-ignore
        const launch = await (0, recoverParser_1.recoverLaunchFromLogs)(tx, signature);
        // @ts-ignore
        if (launch)
            results.push({ type: "launch", ...launch });
        // @ts-ignore
        const swap = await (0, recoverParser_1.recoverSwapFromLogs)(tx, signature);
        // @ts-ignore
        if (swap)
            results.push({ type: "swap", ...swap });
        if (results.length === 0)
            return res.status(422).json({ error: "no events" });
        res.json({ ok: true, results });
    }
    catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});
/**
 * 提取日志中的 Base64 片段
 */
function extractBase64Lines(logs) {
    const lines = [];
    for (const line of logs) {
        if (line.startsWith("Program data:") || line.startsWith("Program log: ")) {
            const idx = line.indexOf(": ");
            if (idx !== -1) {
                const payload = line.substring(idx + 2).trim();
                if (/^[A-Za-z0-9+/=]+$/.test(payload)) {
                    lines.push(payload);
                }
            }
        }
    }
    return lines;
}
/**
 * 解析 LaunchEvent
 */
function decodeLaunchEvent(base64Lines) {
    try {
        const discriminator = pumpfun_json_1.default.events.find((e) => e.name === "LaunchEvent").discriminator;
        const discBytes = Buffer.from(discriminator);
        for (const b64 of base64Lines) {
            const raw = Buffer.from(b64, "base64");
            if (raw.length < discBytes.length)
                continue;
            const head = raw.subarray(0, discBytes.length);
            if (!head.equals(discBytes))
                continue;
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
                return new bn_js_1.BN(n.toString());
            };
            const creator = readPubkey();
            const mint = readPubkey();
            const bondingCurve = readPubkey();
            const metadata = readPubkey();
            const decimals = readU8();
            const tokenSupply = readU64();
            const reserveLamport = readU64();
            const reserveToken = readU64();
            return {
                creator: creator.toBase58(),
                mint: mint.toBase58(),
                bondingCurve: bondingCurve.toBase58(),
                metadata: metadata.toBase58(),
                decimals,
                tokenSupply,
                reserveLamport,
                reserveToken,
            };
        }
        return null;
    }
    catch (e) {
        console.error("[decodeLaunchEvent] error", e);
        return null;
    }
}
/**
 * 解析 SwapEvent
 */
function decodeSwapEvent(base64Lines, tx) {
    try {
        const discriminator = pumpfun_json_1.default.events.find((e) => e.name === "SwapEvent").discriminator;
        const discBytes = Buffer.from(discriminator);
        for (const b64 of base64Lines) {
            const raw = Buffer.from(b64, "base64");
            if (raw.length < discBytes.length)
                continue;
            const head = raw.subarray(0, discBytes.length);
            if (!head.equals(discBytes))
                continue;
            let offset = 8; // skip discriminator
            const user = new web3_js_1.PublicKey(raw.slice(offset, offset + 32));
            offset += 32;
            const mint = new web3_js_1.PublicKey(raw.slice(offset, offset + 32));
            offset += 32;
            const bonding_curve = new web3_js_1.PublicKey(raw.slice(offset, offset + 32));
            offset += 32;
            const amount_in = raw.readBigUInt64LE(offset);
            offset += 8;
            const direction = raw.readUInt8(offset);
            offset += 1;
            const minimum_receive_amount = raw.readBigUInt64LE(offset);
            offset += 8;
            const amount_out = raw.readBigUInt64LE(offset);
            offset += 8;
            const reserve_lamport = raw.readBigUInt64LE(offset);
            offset += 8;
            const reserve_token = raw.readBigUInt64LE(offset);
            offset += 8;
            return {
                user: user.toBase58(),
                mint: mint.toBase58(),
                bonding_curve: bonding_curve.toBase58(),
                amount_in: new bn_js_1.BN(amount_in.toString()),
                direction,
                minimum_receive_amount: new bn_js_1.BN(minimum_receive_amount.toString()),
                amount_out: new bn_js_1.BN(amount_out.toString()),
                reserve_lamport: new bn_js_1.BN(reserve_lamport.toString()),
                reserve_token: new bn_js_1.BN(reserve_token.toString()),
                time: tx.blockTime || Math.floor(Date.now() / 1000),
            };
        }
        return null;
    }
    catch (e) {
        console.error("[decodeSwapEvent] error", e);
        return null;
    }
}
// @route   POST /coin/:coinId
// @desc    Update coin
// @access  Public
router.post("/:contractAddress", (req, res) => {
    const { body } = req;
    const contractAddress = req.params.contractAddress;
    Coin_1.default.updateOne({ token: contractAddress }, { $set: body })
        .then((updateCoin) => {
        res.status(200).send(updateCoin);
    })
        .catch((err) => res.status(400).json("update is failed!!"));
});
exports.default = router;
//# sourceMappingURL=coin.js.map