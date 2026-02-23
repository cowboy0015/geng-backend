"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.encrypt = encrypt;
exports.decrypt = decrypt;
exports.generateUUID = generateUUID;
const crypto_js_1 = __importDefault(require("crypto-js"));
const uuid_1 = require("uuid");
// 这里示例固定的IV，长度必须是16字节（128位）
const iv = crypto_js_1.default.enc.Utf8.parse('MY6T0X6OCOFyO5yQ');
// 这里示例固定的密钥（key），长度也必须是16/24/32字节
const key = crypto_js_1.default.enc.Utf8.parse('etBBIK0SNrod4YBRP3WINm0vPqQQr54w');
function encrypt(plainText) {
    try {
        const encrypted = crypto_js_1.default.AES.encrypt(plainText, key, { iv, mode: crypto_js_1.default.mode.CBC, padding: crypto_js_1.default.pad.Pkcs7 });
        // 返回Base64字符串
        return encrypted.toString();
    }
    catch (e) {
        throw new Error(`Encryption failed: ${e}`);
    }
}
function decrypt(encryptedText) {
    try {
        const decrypted = crypto_js_1.default.AES.decrypt(encryptedText, key, { iv, mode: crypto_js_1.default.mode.CBC, padding: crypto_js_1.default.pad.Pkcs7 });
        // 解码成UTF8字符串
        return decrypted.toString(crypto_js_1.default.enc.Utf8);
    }
    catch (e) {
        throw new Error(`Decryption failed: ${e}`);
    }
}
function generateUUID() {
    return (0, uuid_1.v4)();
}
//# sourceMappingURL=crypto.js.map