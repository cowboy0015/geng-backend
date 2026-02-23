"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uniqueByTxAndTokenAmount = uniqueByTxAndTokenAmount;
exports.uniqueByTxAndTokenPrice = uniqueByTxAndTokenPrice;
exports.fetchPriceChartDataV2 = fetchPriceChartDataV2;
exports.fetchPriceChartData = fetchPriceChartData;
const Coin_1 = __importDefault(require("../models/Coin"));
const CoinsStatus_1 = __importDefault(require("../models/CoinsStatus"));
function uniqueByTxAndTokenAmount(records) {
    const seen = new Set();
    return records.filter(item => {
        const key = `${item.tx}_${item.tokenAmount}`;
        if (seen.has(key))
            return false;
        seen.add(key);
        return true;
    });
}
function uniqueByTxAndTokenPrice(records) {
    const seen = new Set();
    return records.filter(item => {
        const key = `${item.tx}_${item.price}`;
        if (seen.has(key))
            return false;
        seen.add(key);
        return true;
    });
}
async function fetchPriceChartDataV2(range, token, countBack) {
    // logger.info(`  fetching chart data for pairIndex: ${pairIndex}, start: ${start}, end: ${end}, range: ${range}, token: ${token}`);
    // load price histories from DB
    const priceFeeds = await Coin_1.default.findOne({ token })
        .then(async (coin) => {
        const data = await CoinsStatus_1.default.findOne({ coinId: coin?._id }, { 'record.price': 1, 'record.time': 1, 'record.tx': 1 });
        if (data == undefined)
            return;
        data.record = uniqueByTxAndTokenPrice(data.record);
        if (data.record[1] && data.record[1].price === 0.00003) {
            const record0 = data.record[0];
            const record1 = data.record[1];
            if (record0.time.getTime() < record1.time.getTime()) {
                const record1Time = record1.time;
                record1.time = record0.time;
                record0.time = record1Time;
            }
            data.record[1] = data.record[0];
            data.record[0] = record1;
        }
        return data?.record;
    });
    if (priceFeeds == undefined)
        return;
    const priceHistory = priceFeeds.map((feed) => {
        let price = feed.price;
        return {
            price: price,
            ts: Math.floor(feed.time.getTime() / 1000),
        };
    }).sort((price1, price2) => price1.ts - price2.ts);
    if (!priceHistory.length)
        return [];
    let candlePeriod = 60; // 1 min  default
    switch (range) {
        case 1:
            // default candle period
            break;
        case 5:
            candlePeriod = 300; // 5 mins
            break;
        case 15:
            candlePeriod = 1800; // 30 mins
            break;
        case 60:
            candlePeriod = 3600; // 1 hr
            break;
        case 120:
            candlePeriod = 7200; // 2 hrs
            break;
    }
    // convert price feed to candle price data（分组法，避免跨周期错误）
    const candleMap = new Map();
    for (const item of priceHistory) {
        const candleTime = Math.floor(item.ts / candlePeriod) * candlePeriod;
        if (!candleMap.has(candleTime))
            candleMap.set(candleTime, []);
        candleMap.get(candleTime).push(item);
    }
    const sortedTimes = Array.from(candleMap.keys()).sort((a, b) => a - b);
    // 计算所有应有的K线周期
    if (sortedTimes.length === 0)
        return [];
    const allTimes = [];
    const minTime = sortedTimes[0];
    const maxTime = sortedTimes[sortedTimes.length - 1];
    for (let t = minTime; t <= maxTime; t += candlePeriod) {
        allTimes.push(t);
    }
    let cdFeeds = [];
    let lastCandle = null;
    let skip = 0;
    for (let i = 0; i < allTimes.length; i++) {
        const t = allTimes[i];
        const group = candleMap.get(t);
        if (group) {
            group.sort((a, b) => a.ts - b.ts);
            const o = toScientificNotation(group[0].price);
            const c = toScientificNotation(group[group.length - 1].price);
            const h = toScientificNotation(Math.max(...group.map(x => x.price)));
            const l = toScientificNotation(Math.min(...group.map(x => x.price)));
            lastCandle = { o, h, l, c };
            cdFeeds.push({
                o, h, l, c,
                t, // barTime用candleTime
                poolId: token,
            });
            skip = 0;
        }
        else if (lastCandle) {
            // 查找下一个有数据的K线
            let nextIdx = i + 1;
            while (nextIdx < allTimes.length && !candleMap.get(allTimes[nextIdx]))
                nextIdx++;
            if (nextIdx < allTimes.length) {
                const nextGroup = candleMap.get(allTimes[nextIdx]);
                nextGroup.sort((a, b) => a.ts - b.ts);
                const nextO = toScientificNotation(nextGroup[0].price);
                // 只补一根连接K线
                if (skip === 0) {
                    cdFeeds.push({
                        o: lastCandle.c,
                        h: toScientificNotation(Math.max(lastCandle.c, nextO)),
                        l: toScientificNotation(Math.min(lastCandle.c, nextO)),
                        c: nextO,
                        t, // barTime用candleTime
                        poolId: token,
                    });
                }
                skip++;
            }
            else {
                // 后面都没有数据，补平直K线
                cdFeeds.push({
                    o: lastCandle.c,
                    h: lastCandle.c,
                    l: lastCandle.c,
                    c: lastCandle.c,
                    t, // barTime用candleTime
                    poolId: token,
                });
            }
        }
    }
    // const extraCandlesNeeded = countBack - cdFeeds.length;
    // if (extraCandlesNeeded > 0) {
    //   const lastCandle = cdFeeds[0];
    //   const extraCandles = generateExtraCandlesV2(lastCandle, extraCandlesNeeded, candlePeriod);
    //   cdFeeds = [...extraCandles, ...cdFeeds];
    // }
    console.log(cdFeeds);
    return cdFeeds;
}
async function fetchPriceChartData(pairIndex, start, end, range, token, countBack) {
    // logger.info(`  fetching chart data for pairIndex: ${pairIndex}, start: ${start}, end: ${end}, range: ${range}, token: ${token}`);
    // load price histories from DB
    const priceFeeds = await Coin_1.default.findOne({ token })
        .then(async (coin) => {
        const data = await CoinsStatus_1.default.findOne({ coinId: coin?._id }, { 'record.price': 1, 'record.time': 1, 'record.tx': 1 });
        if (data == undefined)
            return;
        data.record = uniqueByTxAndTokenPrice(data.record);
        const _lastRecord = data.record[data.record.length - 1];
        const _lastRecord2 = data.record[data.record.length - 2];
        if (_lastRecord2 && (_lastRecord.time.getTime() > _lastRecord2.time.getTime())) {
            _lastRecord.time = new Date(_lastRecord.time.getTime() - 45 * 1000); // 转换为北京时间
            // if (_lastRecord.lamportAmount > 0) {
            //   _lastRecord.time = new Date(_lastRecord.time.getTime() - 45 * 1000); // 转换为北京时间
            // } else {
            //   _lastRecord.time = new Date(_lastRecord.time.getTime() + 45 * 1000); // 转换为北京时间
            // }
            data.record[data.record.length - 1] = _lastRecord;
        }
        return data?.record;
    });
    if (priceFeeds == undefined)
        return;
    const priceHistory = priceFeeds.map((feed) => {
        let price = feed.price;
        return {
            price: price,
            ts: feed.time.getTime() / 1000,
        };
    }).sort((price1, price2) => price1.ts - price2.ts);
    if (!priceHistory.length)
        return [];
    let candlePeriod = 60; // 1 min  default
    switch (range) {
        case 1:
            // default candle period
            break;
        case 5:
            candlePeriod = 300; // 5 mins
            break;
        case 15:
            candlePeriod = 1800; // 30 mins
            break;
        case 60:
            candlePeriod = 3600; // 1 hr
            break;
        case 120:
            candlePeriod = 7200; // 2 hrs
            break;
    }
    // convert price feed to candle price data
    let cdStart = Math.floor(priceHistory[0].ts / candlePeriod) * candlePeriod;
    let cdEnd = Math.floor(priceHistory[priceHistory.length - 1].ts / candlePeriod) * candlePeriod;
    // let cdStart = start;
    // let cdEnd = end;
    let cdFeeds = [];
    let pIndex = 0;
    for (let curCdStart = cdStart; curCdStart <= cdEnd; curCdStart += candlePeriod) {
        let st = priceHistory[pIndex].price;
        let hi = priceHistory[pIndex].price;
        let lo = priceHistory[pIndex].price;
        let en = priceHistory[pIndex].price;
        let prevIndex = pIndex;
        for (; pIndex < priceHistory.length;) {
            if (hi < priceHistory[pIndex].price)
                hi = priceHistory[pIndex].price;
            if (lo > priceHistory[pIndex].price)
                lo = priceHistory[pIndex].price;
            en = priceHistory[pIndex].price;
            // break new candle data starts
            if (priceHistory[pIndex].ts >= curCdStart + candlePeriod)
                break;
            pIndex++;
        }
        if (prevIndex !== pIndex)
            cdFeeds.push({
                open: st,
                high: hi,
                low: lo,
                close: en,
                time: curCdStart,
            });
    }
    const extraCandlesNeeded = countBack - cdFeeds.length;
    if (extraCandlesNeeded > 0) {
        const lastCandle = cdFeeds[0];
        const extraCandles = generateExtraCandles(lastCandle, extraCandlesNeeded, candlePeriod);
        cdFeeds = [...extraCandles, ...cdFeeds];
    }
    return cdFeeds;
}
const generateExtraCandlesV2 = (lastCandle, numberOfCandles, candlePeriod) => {
    const extraCandles = [];
    for (let i = 1; i <= numberOfCandles; i++) {
        const newTime = lastCandle.t - (i * candlePeriod);
        extraCandles.unshift({
            o: lastCandle.o,
            h: lastCandle.h,
            l: lastCandle.l,
            c: lastCandle.c,
            t: newTime,
            poolId: lastCandle.poolId,
        });
    }
    return extraCandles;
};
const generateExtraCandles = (lastCandle, numberOfCandles, candlePeriod) => {
    const extraCandles = [];
    for (let i = 1; i <= numberOfCandles; i++) {
        const newTime = lastCandle.time - (i * candlePeriod);
        extraCandles.unshift({
            open: lastCandle.low,
            high: lastCandle.low,
            low: lastCandle.low,
            close: lastCandle.low,
            time: newTime,
        });
    }
    return extraCandles;
};
function toScientificNotation(num, decimals = 4) {
    // 使用 toExponential 并指定小数位数
    // return num.toExponential(decimals);
    return num;
}
// c6c5584d65834863aedcb5d12d4ddd2eb69b8454
//# sourceMappingURL=chart.js.map