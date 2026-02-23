
import express from "express";
import cors from "cors";
import bodyParser from "body-parser";
import "dotenv/config";
import userRoutes from "./routes/user";
import coinRoutes from "./routes/coin";
import messageRoutes from "./routes/feedback";
import coinTradeRoutes from "./routes/coinTradeRoutes";
import chartRoutes from "./routes/chart";
import solKeyRoutes from "./routes/solKey";
import recoverRoutes from "./routes/recover";

import userRoutesV2 from "./routes/v2/user";
import coinRoutesV2 from "./routes/v2/coin";
import messageRoutesV2 from "./routes/v2/feedback";
import coinTradeRoutesV2 from "./routes/v2/coinTradeRoutes";
import chartRoutesV2 from "./routes/v2/chart";
import solKeyRoutesV2 from "./routes/v2/solKey";
import recoverRoutesV2 from "./routes//v2/recover";

import { init } from "./db/dbConncetion";
import { socketio } from "./sockets";
import {
  listenerForEvents,
} from "./program/web3";
import { startRecoverJob } from "./jobs/recoverJob";

console.log("PROGRAM ID:", process.env.NEXT_PUBLIC_PROGRAM_ID);
console.log("PUBLIC_SOLANA_RPC:", process.env.PUBLIC_SOLANA_RPC);
console.log("PUBLIC_SOLANA_WS:", process.env.PUBLIC_SOLANA_WS);

const app = express();
const port = process.env.PORT || 5000;

const whitelist = ["http://localhost:3000"];

const corsOptions = {
  origin: "*",
  credentials: false,
  sameSite: "none",
};

app.use(cors(corsOptions));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

init();

app.get("/", async (req, res) => {
  res.json("Success!!");
});

app.use('/user/', userRoutes);
app.use('/coin/', coinRoutes);
app.use('/feedback/', messageRoutes);
app.use('/cointrade/', coinTradeRoutes);
app.use('/chart/', chartRoutes);
app.use('/solkey/', solKeyRoutes);
app.use('/recover/', recoverRoutes);

app.use('/v2/user/', userRoutesV2);
app.use('/v2/coin/', coinRoutesV2);
app.use('/v2/feedback/', messageRoutesV2);
app.use('/v2/cointrade/', coinTradeRoutesV2);
app.use('/v2/chart/', chartRoutesV2);
app.use('/v2/solkey/', solKeyRoutesV2);
app.use('/v2/recover/', recoverRoutesV2);

export const server = app.listen(port, async () => {
  console.log(`server is listening on ${port}`);
  listenerForEvents();
  startRecoverJob(); 
});
socketio(server);