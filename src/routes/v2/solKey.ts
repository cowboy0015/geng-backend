import express from "express";
import solKey from "../../db/solKey";
import { encrypt } from "../../utils/crypto";
import { getMinitInfo } from "../../program/web3";



const router = express.Router();

// @route   GET /coin/
// @desc    Get all created coins
// @access  Public
router.get('/getKey', async (req, res) => {
  try {
    let data = await solKey.getKey();
    if (!data.key) {
      return res.status(200).send({ data: { ...data } });
    }
    // 判断当前地址有没有mint信息
    let minfo = await getMinitInfo(data.token);
    if (minfo) {
        await solKey.delKeyByMint(data.token);
        data = await solKey.getKey();
        minfo = await getMinitInfo(data.token);
    }
    data.key = data.key && encrypt(data.key);
    if (minfo) {
      return res.status(200).send({ data: { ...data, ...minfo, status: 1 } });
    }
     
    data.status = 0; // 0表示没有mint信息
    return res.status(200).send({ data: data });
  } catch (e) {
    console.error(e);
    return res.status(500).send({});
  }
})
router.get('/getKeyByMint', async (req, res) => {
   try {
     const { mint } = req.query;
     if (!mint || typeof mint !== 'string') {
       return res.status(400).send({ error: 'Invalid mint address' });
     }  
     const data = await solKey.getKeyByMint(mint);
     return res.status(200).send({ data: data });
   } catch (e) {
     console.error(e);
     return res.status(500).send({});
   }
} )
router.get('/delKeyByMint', async (req, res) => {
   try {
     const { mint } = req.query;
     if (!mint || typeof mint !== 'string') {
       return res.status(400).send({ error: 'Invalid mint address' });
     }  
     const data = await solKey.delKeyByMint(mint);
     return res.status(200).send({ data: data });
   } catch (e) {
     console.error(e);
     return res.status(500).send({});
   }
} )

export default router;


