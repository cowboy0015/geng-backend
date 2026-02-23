"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const Feedback_1 = __importDefault(require("../../models/Feedback"));
const sockets_1 = require("../../sockets");
const Coin_1 = __importDefault(require("../../models/Coin"));
const User_1 = __importDefault(require("../../models/User"));
const router = express_1.default.Router();
// @route   GET /message/:
// @desc    Get messages about this coin
// @access  Public
router.get('/coin/:contractAddress', async (req, res) => {
    const contractAddress = req.params.contractAddress;
    const coinId = await Coin_1.default.findOne({ token: contractAddress }).select(`_id`);
    Feedback_1.default.find({ coinId }).populate('sender').then(messages => res.status(200).send(messages))
        .catch(err => res.status(400).json(err));
});
// @route   GET /message/:
// @desc    Get messages about this user
// @access  Public
router.get('/user/:userAddress', async (req, res) => {
    const userAddress = req.params.userAddress;
    const sender = await User_1.default.findOne({ wallet: userAddress }).select(`_id`);
    Feedback_1.default.find({ sender }).then(messages => res.status(200).send(messages))
        .catch(err => res.status(400).json(err));
});
// @route   POST /message/
// @desc    Save new Message
// @access  Public
router.post('/', async (req, res) => {
    const { body } = req;
    try {
        const newMsg = new Feedback_1.default(body);
        console.log("newMsg-->", newMsg);
        const messages = await newMsg.save();
        const updatedMsg = await Feedback_1.default.findOne({ _id: messages._id }).populate('sender');
        console.log("updatedMsg", updatedMsg);
        const updatedCoin = await Coin_1.default.findByIdAndUpdate(body.coinId, {
            $inc: { reply: 1 }, // Increment the reply field by 1
        }, {
            new: true // Return the updated document
        });
        console.log("updatedCoin-->", updatedCoin);
        sockets_1.io?.emit("MessageUpdated", body.coinId, updatedMsg);
        return res.status(200).send(messages);
    }
    catch (err) {
        console.log(err);
        return res.status(400).json(err);
    }
});
exports.default = router;
//# sourceMappingURL=feedback.js.map