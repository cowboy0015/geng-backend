"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.recoverAllSwapTx = void 0;
const Coin_1 = __importDefault(require("../models/Coin"));
const CoinsStatus_1 = __importDefault(require("../models/CoinsStatus"));
const User_1 = __importDefault(require("../models/User"));
const web3_1 = require("../program/web3");
const recoverParser_1 = require("../utils/recoverParser");
const recoverAllSwapTx = async () => {
    try {
        // 构建查询条件
        const query = {};
        // 执行查询
        const coins = await Coin_1.default.find(query);
        for (const coin of coins) {
            const userId = await User_1.default.findOne({ wallet: coin.creator.toString() }).select('_id');
            const coinStatus = await CoinsStatus_1.default.findOne({ coinId: coin?._id });
            if (coinStatus.record.length === 1) {
                const record0 = coinStatus.record[0];
                console.log('Found user: ', userId);
                console.log("Found record0-->", record0.tx);
                const tx = await web3_1.connection.getTransaction(record0.tx, {
                    commitment: "confirmed",
                    maxSupportedTransactionVersion: 0,
                });
                // @ts-ignore
                await (0, recoverParser_1.recoverSwapFromLogs)(tx, record0.tx, 'all');
            }
        }
    }
    catch (error) {
        console.error('Error fetching coins:', error);
    }
};
exports.recoverAllSwapTx = recoverAllSwapTx;
//# sourceMappingURL=recoverAllSwapTx.js.map