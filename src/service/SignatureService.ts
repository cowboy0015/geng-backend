import { PublicKey, Connection } from '@solana/web3.js';

export class SolanaSignatureVerifier {
    /**
     * 验证签名（简化版）
     */
    static async verify(data: {
        wallet: string;
        time: number;
        signature: string;
        message?: string; // 可选：如果前端签了特定消息
    }): Promise<boolean> {
        try {
            // 1. 时间验证
            if (!this.isTimestampValid(data.time)) {
                return false;
            }
            // 2. 地址验证
            const publicKey = new PublicKey(data.wallet);
            // 3. 构造消息
            const msgDef = 'Sign in to geng.one: '
            const signInMsg = `${msgDef}${data.time}`
            const messageBytes = new TextEncoder().encode(signInMsg);

            // 4. 转换签名
            const bs58 = require('bs58');
            const signatureBytes = bs58.decode(data.signature);
            
            // 5. 验证签名
            return await this.verifyEd25519Signature(
                messageBytes,
                signatureBytes,
                publicKey.toBytes()
            );
            
        } catch {
            return false;
        }
    }
    
    /**
     * 时间戳验证
     */
    private static isTimestampValid(timestamp: number): boolean {
        const now = Math.floor(Date.now() / 1000);
        const diff = Math.abs(now - timestamp);
        return diff <= 30000; // 5分钟内有效
    }
    
    /**
     * ed25519签名验证
     */
    private static async verifyEd25519Signature(
        message: Uint8Array,
        signature: Uint8Array,
        publicKey: Uint8Array
    ): Promise<boolean> {
        try {
            // 优先使用@noble/ed25519
            const { verify } = await import('@noble/ed25519');
            return verify(signature, message, publicKey);
        } catch {
            try {
                // 备选：使用tweetnacl
                const nacl = await import('tweetnacl');
                return nacl.sign.detached.verify(message, signature, publicKey);
            } catch {
                return false;
            }
        }
    }
    
    /**
     * 生成验证消息（供前端使用）
     */
    static generateVerificationMessage(wallet: string): {
        message: string;
        timestamp: number;
    } {
        const timestamp = Math.floor(Date.now() / 1000);
        const message = `Sign this message to authenticate.\n\nWallet: ${wallet}\nTimestamp: ${timestamp}\n\nBy signing, you confirm you own this wallet.`;
        
        return {
            message,
            timestamp
        };
    }
}