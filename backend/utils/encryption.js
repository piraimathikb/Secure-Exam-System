
const crypto = require("crypto");
const { getEncryptionKey } = require("../config/vault");

const ALGORITHM = "aes-256-gcm";

async function encryptData(data) {
  const key = Buffer.from(await getEncryptionKey(), "base64");

  if (key.length !== 32) {
    throw new Error("Invalid AES-256 encryption key");
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(data, "utf8"),
    cipher.final()
  ]);

  return {
    algorithm: ALGORITHM,
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    encryptedData: encrypted.toString("base64")
  };
}

async function decryptData(encryptedObject) {
  const key = Buffer.from(await getEncryptionKey(), "base64");

  if (key.length !== 32) {
    throw new Error("Invalid AES-256 encryption key");
  }

  const iv = Buffer.from(encryptedObject.iv, "base64");
  const authTag = Buffer.from(encryptedObject.authTag, "base64");
  const encryptedData = Buffer.from(
    encryptedObject.encryptedData,
    "base64"
  );

  if (iv.length !== 12 || authTag.length !== 16) {
    throw new Error("Invalid encrypted data format");
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encryptedData),
    decipher.final()
  ]);

  return decrypted.toString("utf8");
}

module.exports = { encryptData, decryptData };
