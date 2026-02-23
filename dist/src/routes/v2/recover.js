"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const initRecoverState_1 = require("../../jobs/initRecoverState");
const recoverTx_1 = require("../../jobs/recoverTx");
const recoverAllSwapTx_1 = require("../../jobs/recoverAllSwapTx");
const router = express_1.default.Router();
// @route   GET /coin/
// @desc    Get all created coins
// @access  Public
router.get('/initState', async (req, res) => {
    try {
        await (0, initRecoverState_1.initRecoverState)();
        return res.status(200).send({ data: "Recovery state initialized" });
    }
    catch (e) {
        console.error(e);
        return res.status(500).send({});
    }
});
router.get('/recoverTx', async (req, res) => {
    try {
        const { signature } = req.query;
        await (0, recoverTx_1.recoverMissedTransaction)(signature);
        return res.status(200).send({ data: "Recovery transaction processed" });
    }
    catch (e) {
        console.error(e);
        return res.status(500).send({});
    }
});
router.get('/all', async (req, res) => {
    try {
        await (0, recoverAllSwapTx_1.recoverAllSwapTx)();
        return res.status(200).send({ data: "Recovery transaction processed" });
    }
    catch (e) {
        console.error(e);
        return res.status(500).send({});
    }
});
exports.default = router;
//# sourceMappingURL=recover.js.map