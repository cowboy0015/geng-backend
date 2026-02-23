"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SolanaSignatureVerifier = void 0;
const web3_js_1 = require("@solana/web3.js");
class SolanaSignatureVerifier {
    /**
     * 验证签名（简化版）
     */
    static async verify(data) {
        try {
            // 1. 时间验证
            if (!this.isTimestampValid(data.time)) {
                return false;
            }
            // 2. 地址验证
            const publicKey = new web3_js_1.PublicKey(data.wallet);
            // 3. 构造消息
            const msgDef = 'Sign in to geng.one: ';
            const signInMsg = `${msgDef}${data.time}`;
            const messageBytes = new TextEncoder().encode(signInMsg);
            // 4. 转换签名
            const bs58 = require('bs58');
            const signatureBytes = bs58.decode(data.signature);
            // 5. 验证签名
            return await this.verifyEd25519Signature(messageBytes, signatureBytes, publicKey.toBytes());
        }
        catch {
            return false;
        }
    }
    /**
     * 时间戳验证
     */
    static isTimestampValid(timestamp) {
        const now = Math.floor(Date.now() / 1000);
        const diff = Math.abs(now - timestamp);
        return diff <= 30000; // 5分钟内有效
    }
    /**
     * ed25519签名验证
     */
    static async verifyEd25519Signature(message, signature, publicKey) {
        try {
            // 优先使用@noble/ed25519
            const { verify } = await Promise.resolve().then(() => __importStar(require('@noble/ed25519')));
            return verify(signature, message, publicKey);
        }
        catch {
            try {
                // 备选：使用tweetnacl
                const nacl = await Promise.resolve().then(() => __importStar(require('tweetnacl')));
                return nacl.sign.detached.verify(message, signature, publicKey);
            }
            catch {
                return false;
            }
        }
    }
    /**
     * 生成验证消息（供前端使用）
     */
    static generateVerificationMessage(wallet) {
        const timestamp = Math.floor(Date.now() / 1000);
        const message = `Sign this message to authenticate.\n\nWallet: ${wallet}\nTimestamp: ${timestamp}\n\nBy signing, you confirm you own this wallet.`;
        return {
            message,
            timestamp
        };
    }
}
exports.SolanaSignatureVerifier = SolanaSignatureVerifier;
//# sourceMappingURL=SignatureService.js.map