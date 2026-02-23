"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AgentsLandListener = void 0;
const anchor_1 = require("@coral-xyz/anchor");
const web3_1 = require("../program/web3");
const js_1 = require("@metaplex-foundation/js");
// import { setCoinStatus } from "../routes/coinStatus";
class AgentsLandListener {
    constructor(connection) {
        this.connection = connection;
        this.metaplex = js_1.Metaplex.make(this.connection);
    }
    listenProgramEvents(programId) {
        if (!programId) {
            console.error("Program Id is empty");
            return 0;
        }
        const program = new anchor_1.Program(web3_1.pumpProgramInterface, {
            connection: this.connection,
        });
        // Add an event listener for "launchEvent"
        const launchId = program.addEventListener("launchEvent", async (event, _, signature) => {
            console.log("Received launchEvent:", event);
            try {
                const token = await this.metaplex
                    .nfts()
                    .findByMint({ mintAddress: event.mint }, { commitment: "confirmed" });
                const coinInfo = {
                    creator: event.creator.toBase58(),
                    decimals: event.decimals,
                    name: token.name,
                    ticker: token.symbol,
                    description: token.json?.description,
                    token: event.mint.toBase58(),
                    tx: signature,
                    url: token.json?.image || token.uri,
                    tokenReserves: event.reserveToken.toNumber(),
                    lamportReserves: event.reserveLamport.toNumber(),
                };
                // await createToken(coinInfo);
            }
            catch (error) {
                logger.error("error storing coin info into the db: ", error);
            }
        });
        const swapId = program.addEventListener("swapEvent", async (event, _, signature) => {
            console.log("Received swapEvent:", event);
            try {
                const coinStatusResult = {
                    tx: signature,
                    mint: event.mint.toBase58(),
                    user: event.user.toBase58(),
                    swapDirection: event.direction,
                    lamportAmount: event.direction === 0 ? event.amountIn.toNumber() : event.amountOut.toNumber(),
                    tokenAmount: event.direction === 0 ? event.amountOut.toNumber() : event.amountIn.toNumber(),
                    tokenReserves: event.reserveToken.toNumber(),
                    lamportReserves: event.reserveLamport.toNumber(),
                };
                // await setCoinStatus(coinStatusResult);
            }
            catch (error) {
                logger.error("error storing swap tx into the db: ", error);
            }
        });
        console.log("Listener added with ID:", launchId);
    }
}
exports.AgentsLandListener = AgentsLandListener;
//# sourceMappingURL=AgentsLandListener.js.map