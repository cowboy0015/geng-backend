import express from "express";
import { initRecoverState } from "../../jobs/initRecoverState";
import { recoverMissedTransaction } from "../../jobs/recoverTx";
import { recoverAllSwapTx } from "../../jobs/recoverAllSwapTx";

const router = express.Router();

// @route   GET /coin/
// @desc    Get all created coins
// @access  Public
router.get('/initState', async (req, res) => {
  try {
    await initRecoverState();
    return res.status(200).send({ data: "Recovery state initialized" });
  } catch (e) {
    console.error(e);
    return res.status(500).send({});
  }
})

router.get('/recoverTx', async (req, res) => {
  try {
    const { signature } = req.query as { signature?: string };
    await recoverMissedTransaction(signature);
    return res.status(200).send({ data: "Recovery transaction processed" });
  } catch (e) {
    console.error(e);
    return res.status(500).send({});
  }
})

router.get('/all', async (req, res) => {
  try {
    await recoverAllSwapTx();
    return res.status(200).send({ data: "Recovery transaction processed" });
  } catch (e) {
    console.error(e);
    return res.status(500).send({});
  }
})


export default router;


