"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculateMarketCap = exports.calculateTokenPrice = exports.fromBig = exports.toBig = void 0;
const anchor_1 = require("@coral-xyz/anchor");
const constants_1 = require("./constants");
const toBig = (value, decimals) => {
    return new anchor_1.BN(value).mul(new anchor_1.BN(10 ** decimals));
};
exports.toBig = toBig;
const fromBig = (value, decimals) => {
    return value.div(new anchor_1.BN(10 ** decimals)).toNumber();
};
exports.fromBig = fromBig;
const calculateTokenPrice = (tokenReserves, lamportReserves, tokenDecimals, solPriceinUSD) => {
    const tokenReservesNum = (0, exports.fromBig)(tokenReserves, tokenDecimals);
    const lamportReservesNum = (0, exports.fromBig)(lamportReserves, 9);
    return (solPriceinUSD * lamportReservesNum) / tokenReservesNum;
};
exports.calculateTokenPrice = calculateTokenPrice;
const calculateMarketCap = (tokenReserves, decimals, tokenPrice) => {
    const tokenReservesNum = (0, exports.fromBig)(tokenReserves, decimals);
    const circulatingSupply = (tokenReservesNum * constants_1.TEST_INIT_BONDING_CURVE) / 100;
    return circulatingSupply * tokenPrice;
};
exports.calculateMarketCap = calculateMarketCap;
//# sourceMappingURL=calculateTokenPrice.js.map