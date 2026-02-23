import CryptoJS from 'crypto-js'
import { v4 as uuidv4 } from 'uuid';

// 这里示例固定的IV，长度必须是16字节（128位）
const iv = CryptoJS.enc.Utf8.parse('MY6T0X6OCOFyO5yQ')

// 这里示例固定的密钥（key），长度也必须是16/24/32字节
const key = CryptoJS.enc.Utf8.parse('etBBIK0SNrod4YBRP3WINm0vPqQQr54w')

export function encrypt(plainText: string): string {
  try {
    const encrypted = CryptoJS.AES.encrypt(plainText, key, { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 })
    // 返回Base64字符串
    return encrypted.toString()
  } catch (e) {
    throw new Error(`Encryption failed: ${e}`)
  }
}

export function decrypt(encryptedText: string): string {
  try {
    const decrypted = CryptoJS.AES.decrypt(encryptedText, key, { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 })
    // 解码成UTF8字符串
    return decrypted.toString(CryptoJS.enc.Utf8)
  } catch (e) {
    throw new Error(`Decryption failed: ${e}`)
  }
}

export function generateUUID(): string {
  return uuidv4()
}

