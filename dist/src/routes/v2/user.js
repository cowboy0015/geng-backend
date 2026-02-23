"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// routes/users.js
const express_1 = __importDefault(require("express"));
const User_1 = __importDefault(require("../../models/User"));
const PendingUser_1 = __importDefault(require("../../models/PendingUser"));
const crypto_1 = __importDefault(require("crypto"));
const joi_1 = __importDefault(require("joi"));
const bs58_1 = __importDefault(require("bs58"));
const tweetnacl_1 = __importDefault(require("tweetnacl"));
const web3_js_1 = require("@solana/web3.js");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const SignatureService_1 = require("../../service/SignatureService");
const TokenService_1 = require("../../service/TokenService");
const crypto_2 = require("../../utils/crypto");
const router = express_1.default.Router();
router.post('/request-token', async (req, res) => {
    const body = req.body;
    // 验证签名
    const isValid = await SignatureService_1.SolanaSignatureVerifier.verify(body);
    console.log("isValid-->", isValid);
    if (!isValid) {
        return res.status(401).json({ error: '无效的签名' });
    }
    // 创建并返回token
    const { token, expiresAt } = await TokenService_1.TokenService.createUserToken(body.wallet);
    return res.status(200).json({
        id: (0, crypto_2.generateUUID)(),
        success: true,
        data: {
            token,
            expiresAt
        },
    });
});
// @route   POST api/users
// @desc    Resgister user
// @access  Public
router.post("/", async (req, res) => {
    // Validate form
    const { body } = req;
    const UserSchema = joi_1.default.object().keys({
        name: joi_1.default.string().required(),
        wallet: joi_1.default.string().required(),
        isLedger: joi_1.default.boolean().required(),
    });
    const inputValidation = UserSchema.validate(body);
    if (inputValidation.error) {
        return res
            .status(400)
            .json({ error: inputValidation.error.details[0].message });
    }
    const wallet = body.wallet;
    const userData = await User_1.default.findOne({ wallet });
    if (!userData == false)
        return res.status(200).send(userData);
    const exisitingPendingUser = await PendingUser_1.default.findOne({ wallet });
    try {
        if (exisitingPendingUser == null) {
            const nonce = crypto_1.default.randomBytes(8).toString("hex");
            const newPendingUser = new PendingUser_1.default({
                name: body.name,
                wallet,
                nonce,
                isLedger: body.isLedger,
            });
            console.log(newPendingUser);
            newPendingUser.save().then((user) => {
                res.status(200).send(user);
            });
        }
        else {
            res
                .status(400)
                .json({ message: "A user with this wallet already requested." });
        }
    }
    catch (error) {
        throw new Error("error");
    }
});
// @route   POST api/users/login
// @desc    Resgister user
// @access  Public
router.post("/login", async (req, res) => {
    try {
        const { wallet } = req.body;
        const user = await User_1.default.findOne({ wallet });
        if (!user) {
            res.status(404).json({ message: "User not found" });
        }
        else {
            const token = jsonwebtoken_1.default.sign({
                id: user._id,
                name: user.name,
                wallet,
            }, "secret", {
                algorithm: "HS256",
                expiresIn: "60m",
            });
            return res.status(200).json({ token });
        }
    }
    catch (error) {
        res.status(500).json({ error });
    }
});
// @route   POST api/users/:nonce
// @desc    Confirm and Register user
// @access  Public
router.post("/confirm", async (req, res) => {
    const body = {
        name: req.body.name,
        wallet: req.body.wallet,
        isLedger: req.body.isLedger,
        signature: req.body.signature,
        nonce: req.body.nonce,
    };
    // Validate form
    const UserSchema = joi_1.default.object().keys({
        name: joi_1.default.string().required(),
        wallet: joi_1.default.string().required(),
        nonce: joi_1.default.string().required(),
        signature: joi_1.default.string().required(),
        isLedger: joi_1.default.boolean().optional().required(),
    });
    const inputValidation = UserSchema.validate(body);
    if (inputValidation.error) {
        return res
            .status(400)
            .json({ error: inputValidation.error.details[0].message });
    }
    try {
        // const foundUser = await User.findOne({wallet : body.wallet})
        // if(!foundUser == null ) return res.status(400).json("First of all, You have to register User")
        const foundNonce = await PendingUser_1.default.findOneAndDelete({
            nonce: body.nonce,
        }).exec();
        if (foundNonce == null)
            return res.status(400).json("Your request expired");
        // nonce  decode!!
        if (!body.isLedger) {
            const signatureUint8 = bs58_1.default.decode(body.signature);
            const msgUint8 = new TextEncoder().encode(`${process.env.SIGN_IN_MSG} : ${foundNonce.nonce}`);
            const pubKeyUint8 = bs58_1.default.decode(body.wallet);
            const isValidSignature = tweetnacl_1.default.sign.detached.verify(msgUint8, signatureUint8, pubKeyUint8);
            // const isValidSignature = true;
            if (!isValidSignature)
                return res.status(404).json({ error: "Invalid signature" });
        }
        else {
            const ledgerSerializedTx = JSON.parse(body.signature);
            const signedTx = web3_js_1.Transaction.from(Uint8Array.from(ledgerSerializedTx));
            const feePayer = signedTx.feePayer?.toBase58() || "";
            if (feePayer != body.wallet) {
                return res.status(400).json({ error: "Invalid wallet or fee payer" });
            }
            const MEMO_PROGRAM_ID = new web3_js_1.PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
            const inx = signedTx.instructions.find((ix) => ix.programId.toBase58() == MEMO_PROGRAM_ID.toBase58());
            if (!inx) {
                return res
                    .status(503)
                    .json({ error: "Memo program couldn't be verified" });
            }
            if (!signedTx.verifySignatures()) {
                return res.status(503).json({ error: "Could not verify signatures" });
            }
        }
        const userData = {
            name: body.name,
            wallet: body.wallet,
        };
        const newUser = new User_1.default(userData);
        await newUser.save().then((user) => res.status(200).send(user));
    }
    catch (error) {
        console.log("error-->", error);
    }
});
// @route   POST api/users/update/:id
// @desc    update user
// @access  Public
router.post("/update/:userAddress", async (req, res) => {
    const { body } = req;
    const userAddress = req.params.userAddress;
    // Validate form
    const UserSchema = joi_1.default.object().keys({
        name: joi_1.default.string().required(),
        wallet: joi_1.default.string().required(),
        avatar: joi_1.default.string().required(),
    });
    const inputValidation = UserSchema.validate(body);
    if (inputValidation.error) {
        return res
            .status(400)
            .json({ error: inputValidation.error.details[0].message });
    }
    try {
        const updatedUser = await User_1.default.updateOne({ wallet: userAddress }, { $set: body });
        res.status(200).send(updatedUser);
    }
    catch (err) {
        res.status(500).send(err);
    }
});
// GET: Fetch all users
router.get("/", async (req, res) => {
    try {
        const users = await User_1.default.find({});
        res.status(200).send(users);
    }
    catch (error) {
        res.status(500).send(error);
    }
});
// GET: Find user by id
router.get("/:userAddress", async (req, res) => {
    const userAddress = req.params.userAddress;
    try {
        const user = await User_1.default.findOne({ wallet: userAddress });
        if (!user)
            return res.status(404).json();
        return res.status(200).send(user);
    }
    catch (error) {
        return res.status(500).send(error);
    }
});
router.post("/following", async (req, res) => {
    const { target, wallet } = req.body;
    try {
        if (!target || !wallet) {
            return res.status(400).json({
                success: false,
                message: "Target and wallet are required"
            });
        }
        const [targetUser, currentUser] = await Promise.all([
            User_1.default.findOne({ wallet: target }),
            User_1.default.findOne({ wallet })
        ]);
        if (!targetUser || !currentUser) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        // Check if already following
        const isAlreadyFollowing = currentUser.following.some(follow => follow.user === target);
        if (isAlreadyFollowing) {
            return res.status(400).json({
                success: false,
                message: "Already following this user"
            });
        }
        // Update both users atomically
        await Promise.all([
            User_1.default.findOneAndUpdate({ wallet }, { $push: { following: { user: target } } }, { new: true }),
            User_1.default.findOneAndUpdate({ wallet: target }, { $push: { followers: { user: wallet } } }, { new: true })
        ]);
        return res.status(200).json({
            success: true,
            message: "Successfully followed user"
        });
    }
    catch (error) {
        console.error("Follow error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
});
exports.default = router;
//# sourceMappingURL=user.js.map