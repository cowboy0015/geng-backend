// services/SimpleTokenService.ts
import User from '../models/User';

export class TokenService {
  /**
   * 生成UUID token
   */
  static generateToken(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
  
  /**
   * 为用户创建token
   */
  static async createUserToken(wallet: string): Promise<{
    token: string;
    expiresAt: Date;
  }> {
    const token = this.generateToken();
    
    // 设置7天后过期
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    
    // 更新用户
    await User.findOneAndUpdate(
      { wallet },
      { 
        token, 
        tokenExpiresAt: expiresAt 
      },
      { upsert: true, new: true }
    );
    
    return { token, expiresAt };
  }
  
  /**
   * 验证token
   */
  static async verifyToken(token: string): Promise<{
    isValid: boolean;
    user?: any;
    error?: string;
  }> {
    const user = await User.findOne({ 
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
  static async clearToken(token: string): Promise<void> {
    await User.findOneAndUpdate(
      { token },
      { 
        token: null,
        tokenExpiresAt: null 
      }
    );
  }
}