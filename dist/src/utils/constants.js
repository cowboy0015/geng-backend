"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeTxVersion = exports.GLOBAL_VAULT = exports.LAMPORT_RESERVES = exports.TOKEN_RESERVES = exports.TOKEN_DECIMALS = exports.TOKEN_LIST_QUERY_LIMIT = exports.feeDestination = exports.marketProgram = exports.ammProgram = exports.raydiumProgramId = exports.TEST_INIT_BONDING_CURVE = exports.TEST_DECIMALS = exports.TEST_TOKEN_SUPPLY = exports.TEST_VIRTUAL_RESERVES = exports.TEST_URI = exports.TEST_SYMBOL = exports.TEST_NAME = exports.SEED_BONDING_CURVE = exports.SEED_CONFIG = void 0;
const raydium_sdk_1 = require("@raydium-io/raydium-sdk");
const web3_js_1 = require("@solana/web3.js");
exports.SEED_CONFIG = "config";
exports.SEED_BONDING_CURVE = "bonding_curve";
exports.TEST_NAME = "test spl token";
exports.TEST_SYMBOL = "TEST";
exports.TEST_URI = "https://ipfs.io/ipfs/QmWVzSC1ZTFiBYFiZZ6QivGUZ9awPJwqZECSFL1UD4gitC";
exports.TEST_VIRTUAL_RESERVES = 2000000000;
exports.TEST_TOKEN_SUPPLY = 1000000000000;
exports.TEST_DECIMALS = 6;
exports.TEST_INIT_BONDING_CURVE = 95;
// const cluster: Cluster = "devnet";
const cluster = "mainnet-beta";
exports.raydiumProgramId = cluster.toString() == "mainnet-beta" ? raydium_sdk_1.MAINNET_PROGRAM_ID : raydium_sdk_1.DEVNET_PROGRAM_ID;
exports.ammProgram = cluster.toString() == "mainnet-beta"
    ? new web3_js_1.PublicKey("675kPX9MHTjS2zt1qfr1NYHuzeLXfQM9H24wFSUt1Mp8") // mainnet-beta
    : new web3_js_1.PublicKey("HWy1jotHpo6UqeQxx49dpYYdQB8wj9Qk9MdxwjLvDHB8"); // devnet
exports.marketProgram = cluster.toString() == "mainnet-beta"
    ? new web3_js_1.PublicKey("srmqPvymJeFKQ4zGQed1GFppgkRHL9kaELCbyksJtPX") // mainnet-beta
    : new web3_js_1.PublicKey("EoTcMgcDRTJVZDMZWBoU6rhYHZfkNTVEAfz3uUJRcYGj"); // devnet
exports.feeDestination = cluster.toString() == "mainnet-beta"
    ? new web3_js_1.PublicKey("7YttLkHDoNj9wyDur5pM1ejNaAvT9X4eqaYcHQqtj2G5") // Mainnet
    : new web3_js_1.PublicKey("3XMrhbv989VxAMi3DErLV9eJht1pHppW5LbKxe9fkEFR"); // Devnet
exports.TOKEN_LIST_QUERY_LIMIT = 50;
exports.TOKEN_DECIMALS = 6;
exports.TOKEN_RESERVES = 1000000000000000;
exports.LAMPORT_RESERVES = 1000000000;
exports.GLOBAL_VAULT = "global";
exports.makeTxVersion = raydium_sdk_1.TxVersion.LEGACY; // LEGACY
//# sourceMappingURL=constants.js.map