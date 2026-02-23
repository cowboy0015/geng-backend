"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.server = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const body_parser_1 = __importDefault(require("body-parser"));
require("dotenv/config");
const user_1 = __importDefault(require("./routes/user"));
const coin_1 = __importDefault(require("./routes/coin"));
const feedback_1 = __importDefault(require("./routes/feedback"));
const coinTradeRoutes_1 = __importDefault(require("./routes/coinTradeRoutes"));
const chart_1 = __importDefault(require("./routes/chart"));
const solKey_1 = __importDefault(require("./routes/solKey"));
const recover_1 = __importDefault(require("./routes/recover"));
const user_2 = __importDefault(require("./routes/v2/user"));
const coin_2 = __importDefault(require("./routes/v2/coin"));
const feedback_2 = __importDefault(require("./routes/v2/feedback"));
const coinTradeRoutes_2 = __importDefault(require("./routes/v2/coinTradeRoutes"));
const chart_2 = __importDefault(require("./routes/v2/chart"));
const solKey_2 = __importDefault(require("./routes/v2/solKey"));
const recover_2 = __importDefault(require("./routes//v2/recover"));
const dbConncetion_1 = require("./db/dbConncetion");
const sockets_1 = require("./sockets");
const web3_1 = require("./program/web3");
const recoverJob_1 = require("./jobs/recoverJob");
console.log("PROGRAM ID:", process.env.NEXT_PUBLIC_PROGRAM_ID);
console.log("PUBLIC_SOLANA_RPC:", process.env.PUBLIC_SOLANA_RPC);
console.log("PUBLIC_SOLANA_WS:", process.env.PUBLIC_SOLANA_WS);
const app = (0, express_1.default)();
const port = process.env.PORT || 5000;
const whitelist = ["http://localhost:3000"];
const corsOptions = {
    origin: "*",
    credentials: false,
    sameSite: "none",
};
app.use((0, cors_1.default)(corsOptions));
app.use(body_parser_1.default.json());
app.use(body_parser_1.default.urlencoded({ extended: true }));
(0, dbConncetion_1.init)();
app.get("/", async (req, res) => {
    res.json("Success!!");
});
app.use('/user/', user_1.default);
app.use('/coin/', coin_1.default);
app.use('/feedback/', feedback_1.default);
app.use('/cointrade/', coinTradeRoutes_1.default);
app.use('/chart/', chart_1.default);
app.use('/solkey/', solKey_1.default);
app.use('/recover/', recover_1.default);
app.use('/v2/user/', user_2.default);
app.use('/v2/coin/', coin_2.default);
app.use('/v2/feedback/', feedback_2.default);
app.use('/v2/cointrade/', coinTradeRoutes_2.default);
app.use('/v2/chart/', chart_2.default);
app.use('/v2/solkey/', solKey_2.default);
app.use('/v2/recover/', recover_2.default);
exports.server = app.listen(port, async () => {
    console.log(`server is listening on ${port}`);
    (0, web3_1.listenerForEvents)();
    (0, recoverJob_1.startRecoverJob)();
});
(0, sockets_1.socketio)(exports.server);
//# sourceMappingURL=index.js.map