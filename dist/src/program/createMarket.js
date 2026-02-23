"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.execTx = exports.createMarket = void 0;
exports.calculateTotalAccountSize = calculateTotalAccountSize;
exports.getVaultOwnerAndNonce = getVaultOwnerAndNonce;
const web3_js_1 = require("@solana/web3.js");
const spl_token_1 = require("@solana/spl-token");
const bn_js_1 = __importDefault(require("bn.js"));
const serum_1 = require("@project-serum/serum");
const constants_1 = require("../utils/constants");
const EVENT_QUEUE_LENGTH = 2978;
const EVENT_SIZE = 88;
const EVENT_QUEUE_HEADER_SIZE = 32;
const REQUEST_QUEUE_LENGTH = 63;
const REQUEST_SIZE = 80;
const REQUEST_QUEUE_HEADER_SIZE = 32;
const ORDERBOOK_LENGTH = 909;
const ORDERBOOK_NODE_SIZE = 72;
const ORDERBOOK_HEADER_SIZE = 40;
const LOT_SIZE = -3;
const TICK_SIZE = 8;
function calculateTotalAccountSize(individualAccountSize, accountHeaderSize, length) {
    const accountPadding = 12;
    const minRequiredSize = accountPadding + accountHeaderSize + length * individualAccountSize;
    const modulo = minRequiredSize % 8;
    return modulo <= 4
        ? minRequiredSize + (4 - modulo)
        : minRequiredSize + (8 - modulo + 4);
}
;
const TOTAL_EVENT_QUEUE_SIZE = calculateTotalAccountSize(128, EVENT_QUEUE_HEADER_SIZE, EVENT_SIZE);
const TOTAL_REQUEST_QUEUE_SIZE = calculateTotalAccountSize(10, REQUEST_QUEUE_HEADER_SIZE, REQUEST_SIZE);
const TOTAL_ORDER_BOOK_SIZE = calculateTotalAccountSize(201, ORDERBOOK_HEADER_SIZE, ORDERBOOK_NODE_SIZE);
const getVaultNonce = async (market, programId) => {
    let i = 0;
    let result = null;
    while (true) {
        result =
            await getVaultOwnerAndNonce(market, programId, i);
        if (result)
            return result;
        else
            i++;
    }
};
async function getVaultOwnerAndNonce(marketAddress, dexAddress, seedNum) {
    let nonce = new bn_js_1.default(seedNum);
    console.log("nonce:", nonce);
    try {
        console.log("market address: ", marketAddress.toBase58());
        console.log("dex address: ", dexAddress.toBase58());
        const vaultOwner = web3_js_1.PublicKey.createProgramAddressSync([marketAddress.toBuffer(), nonce.toArrayLike(Buffer, "le", 8)], dexAddress);
        console.log("vault owner ", vaultOwner.toBase58());
        return [vaultOwner, nonce];
    }
    catch (e) {
        console.log('error here');
    }
}
const createMarket = async (wallet, baseMintAddress, connection) => {
    try {
        let baseMint;
        let baseMintDecimals;
        let quoteMint;
        let quoteMintDecimals;
        const vaultInstructions = [];
        const marketInstructions = [];
        try {
            const baseMintInfo = await (0, spl_token_1.getMint)(connection, baseMintAddress);
            baseMint = baseMintInfo.address;
            baseMintDecimals = baseMintInfo.decimals;
            const quoteMintInfo = await (0, spl_token_1.getMint)(connection, spl_token_1.NATIVE_MINT);
            quoteMint = quoteMintInfo.address;
            quoteMintDecimals = quoteMintInfo.decimals;
        }
        catch (e) {
            console.error("Invalid mints provided.", e);
            return;
        }
        const timeOut = setTimeout(async () => {
            console.log("Trying market creation again");
            const marketId = await (0, exports.createMarket)(wallet, baseMintAddress, connection);
            return marketId;
        }, 20000);
        const marketAccounts = {
            market: web3_js_1.Keypair.generate(),
            requestQueue: web3_js_1.Keypair.generate(),
            eventQueue: web3_js_1.Keypair.generate(),
            bids: web3_js_1.Keypair.generate(),
            asks: web3_js_1.Keypair.generate(),
            baseVault: web3_js_1.Keypair.generate(),
            quoteVault: web3_js_1.Keypair.generate(),
        };
        const [vaultOwner, vaultOwnerNonce] = await getVaultNonce(marketAccounts.market.publicKey, constants_1.raydiumProgramId.OPENBOOK_MARKET);
        // create vaults
        vaultInstructions.push(web3_js_1.SystemProgram.createAccount({
            fromPubkey: wallet.publicKey,
            newAccountPubkey: marketAccounts.baseVault.publicKey,
            lamports: await connection.getMinimumBalanceForRentExemption(spl_token_1.ACCOUNT_SIZE),
            space: spl_token_1.ACCOUNT_SIZE,
            programId: spl_token_1.TOKEN_PROGRAM_ID,
        }), web3_js_1.SystemProgram.createAccount({
            fromPubkey: wallet.publicKey,
            newAccountPubkey: marketAccounts.quoteVault.publicKey,
            lamports: await connection.getMinimumBalanceForRentExemption(spl_token_1.ACCOUNT_SIZE),
            space: spl_token_1.ACCOUNT_SIZE,
            programId: spl_token_1.TOKEN_PROGRAM_ID,
        }), (0, spl_token_1.createInitializeAccountInstruction)(marketAccounts.baseVault.publicKey, baseMint, vaultOwner), (0, spl_token_1.createInitializeAccountInstruction)(marketAccounts.quoteVault.publicKey, quoteMint, vaultOwner));
        clearTimeout(timeOut);
        // tickSize and lotSize here are the 1e^(-x) values, so no check for ><= 0
        const baseLotSize = Math.round(10 ** baseMintDecimals * Math.pow(10, -1 * LOT_SIZE));
        const quoteLotSize = Math.round(10 ** quoteMintDecimals *
            Math.pow(10, -1 * LOT_SIZE) *
            Math.pow(10, -1 * TICK_SIZE));
        // create market account
        marketInstructions.push(web3_js_1.SystemProgram.createAccount({
            newAccountPubkey: marketAccounts.market.publicKey,
            fromPubkey: wallet.publicKey,
            space: serum_1.Market.getLayout(constants_1.raydiumProgramId.OPENBOOK_MARKET).span,
            lamports: await connection.getMinimumBalanceForRentExemption(serum_1.Market.getLayout(constants_1.raydiumProgramId.OPENBOOK_MARKET).span),
            programId: constants_1.raydiumProgramId.OPENBOOK_MARKET,
        }));
        // create request queue
        marketInstructions.push(web3_js_1.SystemProgram.createAccount({
            newAccountPubkey: marketAccounts.requestQueue.publicKey,
            fromPubkey: wallet.publicKey,
            space: TOTAL_REQUEST_QUEUE_SIZE,
            lamports: await connection.getMinimumBalanceForRentExemption(TOTAL_REQUEST_QUEUE_SIZE),
            programId: constants_1.raydiumProgramId.OPENBOOK_MARKET,
        }));
        // create event queue
        marketInstructions.push(web3_js_1.SystemProgram.createAccount({
            newAccountPubkey: marketAccounts.eventQueue.publicKey,
            fromPubkey: wallet.publicKey,
            space: TOTAL_EVENT_QUEUE_SIZE,
            lamports: await connection.getMinimumBalanceForRentExemption(TOTAL_EVENT_QUEUE_SIZE),
            programId: constants_1.raydiumProgramId.OPENBOOK_MARKET,
        }));
        const orderBookRentExempt = await connection.getMinimumBalanceForRentExemption(TOTAL_ORDER_BOOK_SIZE);
        // create bids
        marketInstructions.push(web3_js_1.SystemProgram.createAccount({
            newAccountPubkey: marketAccounts.bids.publicKey,
            fromPubkey: wallet.publicKey,
            space: TOTAL_ORDER_BOOK_SIZE,
            lamports: orderBookRentExempt,
            programId: constants_1.raydiumProgramId.OPENBOOK_MARKET,
        }));
        // create asks
        marketInstructions.push(web3_js_1.SystemProgram.createAccount({
            newAccountPubkey: marketAccounts.asks.publicKey,
            fromPubkey: wallet.publicKey,
            space: TOTAL_ORDER_BOOK_SIZE,
            lamports: orderBookRentExempt,
            programId: constants_1.raydiumProgramId.OPENBOOK_MARKET,
        }));
        marketInstructions.push(serum_1.DexInstructions.initializeMarket({
            market: marketAccounts.market.publicKey,
            requestQueue: marketAccounts.requestQueue.publicKey,
            eventQueue: marketAccounts.eventQueue.publicKey,
            bids: marketAccounts.bids.publicKey,
            asks: marketAccounts.asks.publicKey,
            baseVault: marketAccounts.baseVault.publicKey,
            quoteVault: marketAccounts.quoteVault.publicKey,
            baseMint,
            quoteMint,
            baseLotSize: new bn_js_1.default(baseLotSize),
            quoteLotSize: new bn_js_1.default(quoteLotSize),
            feeRateBps: 150, // Unused in v3
            quoteDustThreshold: new bn_js_1.default(500), // Unused in v3
            vaultSignerNonce: vaultOwnerNonce,
            programId: constants_1.raydiumProgramId.OPENBOOK_MARKET,
        }));
        console.log("Transactions for market creation is ready, sending transactions");
        try {
            let blockhash = (await connection.getLatestBlockhash("confirmed"));
            const createVaultTx = new web3_js_1.Transaction().add(web3_js_1.ComputeBudgetProgram.setComputeUnitPrice({
                microLamports: 200000,
            }), web3_js_1.ComputeBudgetProgram.setComputeUnitLimit({
                units: 200000,
            }), ...vaultInstructions);
            createVaultTx.recentBlockhash = blockhash.blockhash;
            createVaultTx.feePayer = wallet.publicKey;
            createVaultTx.sign(marketAccounts.baseVault, marketAccounts.quoteVault);
            const createMarketTx = new web3_js_1.Transaction().add(web3_js_1.ComputeBudgetProgram.setComputeUnitPrice({
                microLamports: 200000,
            }), web3_js_1.ComputeBudgetProgram.setComputeUnitLimit({
                units: 200000,
            }), ...marketInstructions);
            createMarketTx.recentBlockhash = blockhash.blockhash;
            createMarketTx.feePayer = wallet.publicKey;
            createMarketTx.sign(marketAccounts.market, marketAccounts.requestQueue, marketAccounts.eventQueue, marketAccounts.bids, marketAccounts.asks);
            await (0, exports.execTx)(createVaultTx, connection, wallet, "finalized");
            await (0, exports.execTx)(createMarketTx, connection, wallet, "finalized");
            return marketAccounts.market.publicKey;
        }
        catch (error) {
            console.error("Error creating market: ", error);
            return;
        }
    }
    catch (error) {
        console.error("Error creating market: ", error);
        return;
    }
};
exports.createMarket = createMarket;
const execTx = async (transaction, connection, payer, commitment = 'confirmed') => {
    try {
        //  Sign the transaction with payer wallet
        const signedTx = await payer.signTransaction(transaction);
        // Serialize, send and confirm the transaction
        const rawTransaction = signedTx.serialize();
        console.log(await connection.simulateTransaction(signedTx));
        // return;
        const txid = await connection.sendRawTransaction(rawTransaction, {
            skipPreflight: true,
            maxRetries: 2,
            preflightCommitment: "processed"
        });
        console.log(`https://solscan.io/tx/${txid}?cluster=custom&customUrl=${connection.rpcEndpoint}`);
        const confirmed = await connection.confirmTransaction(txid, commitment);
        console.log("err ", confirmed.value.err);
    }
    catch (e) {
        console.log(e);
    }
};
exports.execTx = execTx;
//# sourceMappingURL=createMarket.js.map