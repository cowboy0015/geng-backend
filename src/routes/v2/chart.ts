import express from "express";
import { logger } from "../../sockets/logger";
import { fetchPriceChartDataV2 } from "../../utils/chart";
import { generateUUID } from "../../utils/crypto";
import { updateOHLCInRealTime } from "./trade";



const router = express.Router();

// @route   GET /coin/
// @desc    Get all created coins
// @access  Public
router.get('/kline', async (req, res) => {
   const { poolId, range = 5, countBack = 300 }= req.query
   logger.info(`  get charts for poolId: ${poolId}`);
   const chartData: any = await fetchPriceChartDataV2(range as number, poolId as string, countBack as number);
   try {
     if (!chartData) {
        return res.status(404).send({ message: "Chart data not found" });
     }
     
     return res.status(200).send({
        id: generateUUID(),
        success: true,
        data: {
          rows: chartData
      }
     });
   } catch (e) {
      console.error(e);
      return res.status(500).send({ message: "Internal server error" });
   }
} )

export default router;


