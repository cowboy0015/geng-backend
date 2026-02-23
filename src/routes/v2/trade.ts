interface SourceTradeData {
  price: number;
  tx: string;
  time: string | Date;
}

interface TargetOHLCData {
  poolId: string;    // 池子ID
  t: number;         // 时间戳（秒）
  o: number;         // 开盘价
  c: number;         // 收盘价
  h: number;         // 最高价
  l: number;         // 最低价
}

// 按时间间隔分组的数据类型
interface GroupedTradeData {
  timestamp: number;      // 时间段的起始时间戳
  trades: SourceTradeData[]; // 该时间段内的所有交易
}

/**
 * 将交易数据转换为OHLC格式
 * @param poolId 池子ID
 * @param trades 交易数据数组
 * @param timeframe 时间间隔（分钟），默认5分钟
 * @returns OHLC数据数组
 */
function transformTradesToOHLC(
  poolId: string,
  trades: SourceTradeData[],
  timeframe: number = 5
): TargetOHLCData[] {
  if (!trades || trades.length === 0) {
    return [];
  }

  // 1. 按时间排序
  const sortedTrades = [...trades].sort((a, b) => {
    const timeA = new Date(a.time).getTime();
    const timeB = new Date(b.time).getTime();
    return timeA - timeB;
  });

  // 2. 按时间间隔分组
  const groupedTrades = groupTradesByTimeframe(sortedTrades, timeframe);

  // 3. 将每组交易转换为OHLC数据
  const ohlcData = groupedTrades.map(group => {
    if (group.trades.length === 0) {
      return null;
    }

    // 获取价格数组
    const prices = group.trades.map(trade => trade.price);
    
    return {
      poolId: poolId,
      t: Math.floor(group.timestamp / 1000), // 转换为秒级时间戳
      o: prices[0],                          // 开盘价（时间段内第一笔交易）
      c: prices[prices.length - 1],          // 收盘价（时间段内最后一笔交易）
      h: Math.max(...prices),                // 最高价
      l: Math.min(...prices)                 // 最低价
    };
  }).filter(item => item !== null) as TargetOHLCData[];

  return ohlcData;
}

/**
 * 按时间间隔分组交易数据
 */
function groupTradesByTimeframe(
  trades: SourceTradeData[],
  timeframeMinutes: number
): GroupedTradeData[] {
  const timeframeMs = timeframeMinutes * 60 * 1000; // 转换为毫秒
  const groups: GroupedTradeData[] = [];
  
  if (trades.length === 0) return groups;

  // 获取第一笔交易的时间
  const firstTradeTime = new Date(trades[0].time).getTime();
  const firstGroupStart = Math.floor(firstTradeTime / timeframeMs) * timeframeMs;
  
  let currentGroup: GroupedTradeData = {
    timestamp: firstGroupStart,
    trades: []
  };

  for (const trade of trades) {
    const tradeTime = new Date(trade.time).getTime();
    const groupStart = Math.floor(tradeTime / timeframeMs) * timeframeMs;

    // 如果属于当前组
    if (groupStart === currentGroup.timestamp) {
      currentGroup.trades.push(trade);
    } else {
      // 保存当前组
      if (currentGroup.trades.length > 0) {
        groups.push({ ...currentGroup });
      }
      
      // 创建新组
      currentGroup = {
        timestamp: groupStart,
        trades: [trade]
      };
    }
  }

  // 添加最后一组
  if (currentGroup.trades.length > 0) {
    groups.push(currentGroup);
  }

  return groups;
}

/**
 * 单笔交易转OHLC（适用于实时数据）
 */
function transformSingleTradeToOHLC(
  poolId: string,
  trade: SourceTradeData,
  existingOHLC?: TargetOHLCData
): TargetOHLCData {
  const timestamp = Math.floor(new Date(trade.time).getTime() / 1000); // 秒级时间戳
  const price = trade.price;

  // 如果没有现有的OHLC数据，或者属于新的时间段，创建新的OHLC
  if (!existingOHLC || existingOHLC.t !== timestamp) {
    return {
      poolId: poolId,
      t: timestamp,
      o: price,
      c: price,
      h: price,
      l: price
    };
  }

  // 如果属于同一个时间段，更新现有OHLC
  return {
    poolId: poolId,
    t: existingOHLC.t,
    o: existingOHLC.o,  // 开盘价保持不变
    c: price,           // 收盘价更新为最新价格
    h: Math.max(existingOHLC.h, price),  // 更新最高价
    l: Math.min(existingOHLC.l, price)   // 更新最低价
  };
}

/**
 * 实时更新OHLC数据
 */
function updateOHLCInRealTime(
  poolId: string,
  newTrade: SourceTradeData,
  currentOHLCData: TargetOHLCData[]
): TargetOHLCData[] {
  const timestamp = Math.floor(new Date(newTrade.time).getTime() / 1000);
  const latestOHLC = currentOHLCData[currentOHLCData.length - 1];
  
  // 检查是否需要创建新的OHLC柱
  if (!latestOHLC || latestOHLC.t !== timestamp) {
    const newOHLC = transformSingleTradeToOHLC(poolId, newTrade);
    return [...currentOHLCData, newOHLC];
  }
  
  // 更新最新的OHLC柱
  const updatedLatestOHLC = transformSingleTradeToOHLC(poolId, newTrade, latestOHLC);
  const updatedData = [...currentOHLCData];
  updatedData[updatedData.length - 1] = updatedLatestOHLC;
  
  return updatedData;
}

/**
 * 批量转换并包含交易量统计的版本
 */
interface SourceTradeDataWithVolume extends SourceTradeData {
  volume?: number;
}

interface TargetOHLCVData extends TargetOHLCData {
  v?: number; // 交易量
}

function transformTradesToOHLCV(
  poolId: string,
  trades: SourceTradeDataWithVolume[],
  timeframe: number = 5
): TargetOHLCVData[] {
  const groupedTrades = groupTradesByTimeframe(trades, timeframe);
  
  return groupedTrades.map(group => {
    if (group.trades.length === 0) {
      return null;
    }

    const prices = group.trades.map(trade => trade.price);
    const volume = group.trades.reduce((sum, trade) => 
      // @ts-ignore
      sum + (trade.volume || 1), 0); // 如果没有交易量数据，默认为1

    return {
      poolId: poolId,
      t: Math.floor(group.timestamp / 1000),
      o: prices[0],
      c: prices[prices.length - 1],
      h: Math.max(...prices),
      l: Math.min(...prices),
      v: volume
    };
  }).filter(item => item !== null) as TargetOHLCVData[];
}

export { updateOHLCInRealTime, transformTradesToOHLC, transformTradesToOHLCV };


