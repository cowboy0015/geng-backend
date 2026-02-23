import express from "express";
import Message from "../../models/Feedback";
import { Date, Types } from "mongoose";
import { AuthRequest, auth } from "../../middleware/authorization";
import { io } from "../../sockets";
import Coin from "../../models/Coin";
import { updateAsDataDelegateV2 } from "@metaplex-foundation/mpl-token-metadata";
import User from "../../models/User";

const router = express.Router();

// @route   GET /message/:
// @desc    Get messages about this coin
// @access  Public
router.get('/coin/:contractAddress', async (req, res) => {
    const contractAddress: string = req.params.contractAddress;
    const coinId = await Coin.findOne({ token: contractAddress }).select(`_id`)
    Message.find({ coinId }).populate('sender').then(messages => res.status(200).send(messages))
        .catch(err => res.status(400).json(err));
})

// @route   GET /message/:
// @desc    Get messages about this user
// @access  Public
router.get('/user/:userAddress', async (req, res) => {
    const userAddress: string = req.params.userAddress;
    const sender = await User.findOne({ wallet: userAddress }).select(`_id`);
    Message.find({ sender }).then(messages => res.status(200).send(messages))
        .catch(err => res.status(400).json(err));
})

// @route   POST /message/
// @desc    Save new Message
// @access  Public
router.post('/', async (req, res) => {
    const { body } = req;
    try {
        const newMsg = new Message(body);
        console.log("newMsg-->", newMsg)

        const messages = await newMsg.save()
        const updatedMsg = await Message.findOne({ _id: messages._id }).populate('sender');
        console.log("updatedMsg", updatedMsg);
        const updatedCoin = await Coin.findByIdAndUpdate(
            body.coinId,
            {
                $inc: { reply: 1 },          // Increment the reply field by 1
            },
            {
                new: true                    // Return the updated document
            }
        );
        console.log("updatedCoin-->", updatedCoin)
        io?.emit("MessageUpdated", body.coinId, updatedMsg);

        return res.status(200).send(messages)
    } catch (err) {
        console.log(err)
        return res.status(400).json(err)
    }
})

export default router;