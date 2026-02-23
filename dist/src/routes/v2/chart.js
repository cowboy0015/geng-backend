"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const logger_1 = require("../../sockets/logger");
const chart_1 = require("../../utils/chart");
const crypto_1 = require("../../utils/crypto");
const router = express_1.default.Router();
// @route   GET /coin/
// @desc    Get all created coins
// @access  Public
router.get('/kline', async (req, res) => {
    const { poolId, range = 5, countBack = 300 } = req.query;
    logger_1.logger.info(`  get charts for poolId: ${poolId}`);
    const chartData = await (0, chart_1.fetchPriceChartDataV2)(range, poolId, countBack);
    try {
        if (!chartData) {
            return res.status(404).send({ message: "Chart data not found" });
        }
        return res.status(200).send({
            id: (0, crypto_1.generateUUID)(),
            success: true,
            data: {
                rows: chartData
            }
        });
    }
    catch (e) {
        console.error(e);
        return res.status(500).send({ message: "Internal server error" });
    }
});
exports.default = router;
//# sourceMappingURL=chart.js.map