import Coin from "../models/Coin";
import CoinStatus from "../models/CoinsStatus";
import User from "../models/User";
import { connection } from "../program/web3";

import { recoverLaunchFromLogs, recoverSwapFromLogs } from "../utils/recoverParser";

const recoverAllSwapTx = async () => {
  try {

    // 构建查询条件
    const query: any = {};

    // 执行查询
    const coins = await Coin.find(query)
    for (const coin of coins) {
      const userId = await User.findOne({ wallet: coin.creator.toString() }).select('_id');
      const coinStatus = await CoinStatus.findOne({ coinId: coin?._id })
      if (coinStatus.record.length === 1) {
        const record0 = coinStatus.record[0];
        console.log('Found user: ', userId) 
        console.log("Found record0-->", record0.tx);
        const tx = await connection.getTransaction(record0.tx, {
          commitment: "confirmed",
          maxSupportedTransactionVersion: 0,
        });
        // @ts-ignore
        await recoverSwapFromLogs(tx, record0.tx, 'all');
      }
    }

  } catch (error) {
    console.error('Error fetching coins:', error);
  }
}

export { recoverAllSwapTx };




