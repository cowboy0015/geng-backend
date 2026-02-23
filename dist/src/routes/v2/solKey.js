"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const solKey_1 = __importDefault(require("../../db/solKey"));
const crypto_1 = require("../../utils/crypto");
const web3_1 = require("../../program/web3");
const router = express_1.default.Router();
// @route   GET /coin/
// @desc    Get all created coins
// @access  Public
router.get('/getKey', async (req, res) => {
    try {
        let data = await solKey_1.default.getKey();
        if (!data.key) {
            return res.status(200).send({ data: { ...data } });
        }
        // 判断当前地址有没有mint信息
        let minfo = await (0, web3_1.getMinitInfo)(data.token);
        if (minfo) {
            await solKey_1.default.delKeyByMint(data.token);
            data = await solKey_1.default.getKey();
            minfo = await (0, web3_1.getMinitInfo)(data.token);
        }
        data.key = data.key && (0, crypto_1.encrypt)(data.key);
        if (minfo) {
            return res.status(200).send({ data: { ...data, ...minfo, status: 1 } });
        }
        data.status = 0; // 0表示没有mint信息
        return res.status(200).send({ data: data });
    }
    catch (e) {
        console.error(e);
        return res.status(500).send({});
    }
});
router.get('/getKeyByMint', async (req, res) => {
    try {
        const { mint } = req.query;
        if (!mint || typeof mint !== 'string') {
            return res.status(400).send({ error: 'Invalid mint address' });
        }
        const data = await solKey_1.default.getKeyByMint(mint);
        return res.status(200).send({ data: data });
    }
    catch (e) {
        console.error(e);
        return res.status(500).send({});
    }
});
router.get('/delKeyByMint', async (req, res) => {
    try {
        const { mint } = req.query;
        if (!mint || typeof mint !== 'string') {
            return res.status(400).send({ error: 'Invalid mint address' });
        }
        const data = await solKey_1.default.delKeyByMint(mint);
        return res.status(200).send({ data: data });
    }
    catch (e) {
        console.error(e);
        return res.status(500).send({});
    }
});
exports.default = router;
//# sourceMappingURL=solKey.js.map