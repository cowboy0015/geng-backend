// models/User.ts
import { string } from 'joi';
import mongoose, { Types } from 'mongoose';

const PINATA_GATEWAY_URL = process.env.PINATA_GATEWAY_URL;
const defualtImg = process.env.DEFAULT_IMG_HASH

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, },
  wallet: { type: String, required: true, unique: true },
  avatar: { type: String, default: `${PINATA_GATEWAY_URL}/${defualtImg}` },
  followers: [
    { user: { type: String } }
  ],
  following: [{
    user: { type: String }
  }],
  // 简单添加：token和过期时间
  token: { 
    type: String 
  },
  tokenExpiresAt: { 
    type: Date 
  }
});

const User = mongoose.model('User', userSchema);

export default User;