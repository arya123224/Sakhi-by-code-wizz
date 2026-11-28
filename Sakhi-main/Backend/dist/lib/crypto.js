import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from './errors.js';
export function hashToken(token) {
    return createHash('sha256').update(token).digest('hex');
}
function encryptionKey() {
    const key = Buffer.from(env.DATA_ENCRYPTION_KEY, 'base64');
    if (!env.DATA_ENCRYPTION_KEY || key.length !== 32) {
        throw new AppError(503, 'ENCRYPTION_NOT_CONFIGURED', 'Saved health memory is not configured yet.');
    }
    return key;
}
export function encryptSensitiveValue(value) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [iv, tag, ciphertext].map((part) => part.toString('base64url')).join('.');
}
export function decryptSensitiveValue(value) {
    try {
        const [ivText, tagText, ciphertextText] = value.split('.');
        if (!ivText || !tagText || ciphertextText === undefined)
            throw new Error('Malformed encrypted value');
        const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), Buffer.from(ivText, 'base64url'));
        decipher.setAuthTag(Buffer.from(tagText, 'base64url'));
        return Buffer.concat([
            decipher.update(Buffer.from(ciphertextText, 'base64url')),
            decipher.final(),
        ]).toString('utf8');
    }
    catch {
        throw new AppError(500, 'MEMORY_DECRYPT_FAILED', 'A saved memory could not be read.');
    }
}
//# sourceMappingURL=crypto.js.map