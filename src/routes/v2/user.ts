// routes/users.js
import express from "express";
import User from "../../models/User";
import PendingUser from "../../models/PendingUser";
import crypto from "crypto";
import Joi from "joi";
import base58 from "bs58";
import nacl from "tweetnacl";
import { PublicKey, Transaction } from "@solana/web3.js";
import jwt from "jsonwebtoken";
import { SolanaSignatureVerifier } from "../../service/SignatureService";
import { TokenService } from "../../service/TokenService";
import { generateUUID } from "../../utils/crypto";

const router = express.Router();

router.post('/request-token', async (req, res) => {
  const body = req.body;

  // 验证签名
  const isValid = await SolanaSignatureVerifier.verify(body);
  console.log("isValid-->", isValid)
  if (!isValid) {
    return res.status(401).json({ error: '无效的签名' });
  }

  // 创建并返回token
  const { token, expiresAt } = await TokenService.createUserToken(body.wallet);

  return res.status(200).json({
    id: generateUUID(),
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
  const UserSchema = Joi.object().keys({
    name: Joi.string().required(),
    wallet: Joi.string().required(),
    isLedger: Joi.boolean().required(),
  });
  const inputValidation = UserSchema.validate(body);
  if (inputValidation.error) {
    return res
      .status(400)
      .json({ error: inputValidation.error.details[0].message });
  }
  const wallet = body.wallet;
  const userData = await User.findOne({ wallet });
  if (!userData == false) return res.status(200).send(userData);
  const exisitingPendingUser = await PendingUser.findOne({ wallet });
  try {
    if (exisitingPendingUser == null) {
      const nonce = crypto.randomBytes(8).toString("hex");
      const newPendingUser = new PendingUser({
        name: body.name,
        wallet,
        nonce,
        isLedger: body.isLedger,
      });
      console.log(newPendingUser)
      newPendingUser.save().then((user: PendingUserInfo) => {
        res.status(200).send(user);
      });
    } else {
      res
        .status(400)
        .json({ message: "A user with this wallet already requested." });
    }
  } catch (error) {
    throw new Error("error");

  }
});

// @route   POST api/users/login
// @desc    Resgister user
// @access  Public
router.post("/login", async (req, res) => {
  try {
    const { wallet } = req.body;
    const user = await User.findOne({ wallet });
    if (!user) {
      res.status(404).json({ message: "User not found" });
    } else {
      const token = jwt.sign(
        {
          id: user._id,
          name: user.name,
          wallet,
        },
        "secret",
        {
          algorithm: "HS256",
          expiresIn: "60m",
        }
      );
      return res.status(200).json({ token });
    }
  } catch (error) {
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
  const UserSchema = Joi.object().keys({
    name: Joi.string().required(),
    wallet: Joi.string().required(),
    nonce: Joi.string().required(),
    signature: Joi.string().required(),
    isLedger: Joi.boolean().optional().required(),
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
    const foundNonce = await PendingUser.findOneAndDelete({
      nonce: body.nonce,
    }).exec();
    if (foundNonce == null) return res.status(400).json("Your request expired");

    // nonce  decode!!
    if (!body.isLedger) {
      const signatureUint8 = base58.decode(body.signature);
      const msgUint8 = new TextEncoder().encode(
        `${process.env.SIGN_IN_MSG} : ${foundNonce.nonce}`
      );
      const pubKeyUint8 = base58.decode(body.wallet);
      const isValidSignature = nacl.sign.detached.verify(
        msgUint8,
        signatureUint8,
        pubKeyUint8
      );
      // const isValidSignature = true;
      if (!isValidSignature)
        return res.status(404).json({ error: "Invalid signature" });
    } else {
      const ledgerSerializedTx = JSON.parse(body.signature);
      const signedTx = Transaction.from(Uint8Array.from(ledgerSerializedTx));

      const feePayer = signedTx.feePayer?.toBase58() || "";

      if (feePayer != body.wallet) {
        return res.status(400).json({ error: "Invalid wallet or fee payer" });
      }

      const MEMO_PROGRAM_ID = new PublicKey(
        "MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr"
      );

      const inx = signedTx.instructions.find(
        (ix) => ix.programId.toBase58() == MEMO_PROGRAM_ID.toBase58()
      );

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
    const newUser = new User(userData);
    await newUser.save().then((user: UserInfo) => res.status(200).send(user));
  } catch (error) {
    console.log("error-->", error)

  }
});
// @route   POST api/users/update/:id
// @desc    update user
// @access  Public
router.post("/update/:userAddress", async (req, res) => {
  const { body } = req;
  const userAddress = req.params.userAddress;
  // Validate form
  const UserSchema = Joi.object().keys({
    name: Joi.string().required(),
    wallet: Joi.string().required(),
    avatar: Joi.string().required(),
  });
  const inputValidation = UserSchema.validate(body);
  if (inputValidation.error) {
    return res
      .status(400)
      .json({ error: inputValidation.error.details[0].message });
  }
  try {
    const updatedUser = await User.updateOne({ wallet: userAddress }, { $set: body });
    res.status(200).send(updatedUser);
  } catch (err) {
    res.status(500).send(err);
  }
});

// GET: Fetch all users
router.get("/", async (req, res) => {
  try {
    const users = await User.find({});
    res.status(200).send(users);
  } catch (error) {
    res.status(500).send(error);
  }
});

// GET: Find user by id
router.get("/:userAddress", async (req, res) => {
  const userAddress = req.params.userAddress;
  try {
    const user = await User.findOne({ wallet : userAddress});
    if (!user) return res.status(404).json();
    return res.status(200).send(user);
  } catch (error) {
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
      User.findOne({ wallet: target }),
      User.findOne({ wallet })
    ]);
    if (!targetUser || !currentUser) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    // Check if already following
    const isAlreadyFollowing = currentUser.following.some(
      follow => follow.user === target
    );

    if (isAlreadyFollowing) {
      return res.status(400).json({
        success: false,
        message: "Already following this user"
      });
    }

    // Update both users atomically
    await Promise.all([
      User.findOneAndUpdate(
        { wallet },
        { $push: { following: { user: target } } },
        { new: true }
      ),
      User.findOneAndUpdate(
        { wallet: target },
        { $push: { followers: { user: wallet } } },
        { new: true }
      )
    ]);
    return res.status(200).json({
      success: true,
      message: "Successfully followed user"
    });

  } catch (error) {
    console.error("Follow error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
})

export default router;

export interface UserInfo {
  name: string;
  wallet: string;
  avatar?: string;
}

export interface PendingUserInfo {
  name: string;
  wallet: string;
  nonce: string;
}
