"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TokenService = void 0;
// services/SimpleTokenService.ts
const User_1 = __importDefault(require("../models/User"));
class TokenService {
    /**
     * 生成UUID token
     */
    static generateToken() {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
            const r = Math.random() * 16 | 0;
            const v = c === 'x' ? r : (r & 0x3 | 0x8);
            return v.toString(16);
        });
    }
    /**
     * 为用户创建token
     */
    static async createUserToken(wallet) {
        const token = this.generateToken();
        // 设置7天后过期
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);
        // 更新用户
        await User_1.default.findOneAndUpdate({ wallet }, {
            token,
            tokenExpiresAt: expiresAt
        }, { upsert: true, new: true });
        return { token, expiresAt };
    }
    /**
     * 验证token
     */
    static async verifyToken(token) {
        const user = await User_1.default.findOne({
            token,
            tokenExpiresAt: { $gt: new Date() } // 检查是否过期
        });
        if (!user) {
            return {
                isValid: false,
                error: '无效或过期的token'
            };
        }
        return {
            isValid: true,
            user: {
                id: user._id,
                name: user.name,
                wallet: user.wallet,
                avatar: user.avatar
            }
        };
    }
    /**
     * 清除token
     */
    static async clearToken(token) {
        await User_1.default.findOneAndUpdate({ token }, {
            token: null,
            tokenExpiresAt: null
        });
    }
}
exports.TokenService = TokenService;
//# sourceMappingURL=TokenService.js.map