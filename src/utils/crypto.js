const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function getEncryptionKey() {
  const keyHex = process.env.ENCRYPTION_KEY;

  if (!keyHex) {
    throw new Error('Variável de ambiente ENCRYPTION_KEY não definida.');
  }

  const key = Buffer.from(keyHex, 'hex');

  if (key.length !== 32) {
    throw new Error('ENCRYPTION_KEY deve conter exatamente 64 caracteres hexadecimais (32 bytes).');
  }

  return key;
}

function encryptAES256(plainText) {
  if (typeof plainText !== 'string' || !plainText.length) {
    throw new Error('Valor inválido para criptografia.');
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

function decryptAES256(payload) {
  if (typeof payload !== 'string') {
    throw new Error('Payload criptografado inválido.');
  }

  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Formato do payload criptografado inválido.');
  }

  const [ivHex, authTagHex, encryptedHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const encrypted = Buffer.from(encryptedHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}

function createBlindIndex(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Valor inválido para criação de blind index.');
  }

  const secret = process.env.BLIND_INDEX_SECRET || process.env.ENCRYPTION_KEY;
  if (!secret) {
    throw new Error('Variável de ambiente BLIND_INDEX_SECRET ou ENCRYPTION_KEY não definida.');
  }

  const normalized = value.trim().toLowerCase();
  return crypto.createHmac('sha256', secret).update(normalized).digest('hex');
}

module.exports = {
  encryptAES256,
  decryptAES256,
  createBlindIndex,
};
