
require("dotenv").config();

const vault = require("node-vault")({
  apiVersion: "v1",
  endpoint: process.env.VAULT_ADDR,
  token: process.env.VAULT_TOKEN
});

async function storeEncryptionKey() {
  const key = process.env.ENCRYPTION_KEY;

  if (!key) {
    throw new Error("ENCRYPTION_KEY is missing from .env");
  }

  await vault.write("secret/data/secure-exam", {
    data: {
      encryptionKey: key
    }
  });

  console.log("Encryption key stored in Vault successfully.");
}

async function getEncryptionKey() {
  const response = await vault.read("secret/data/secure-exam");
  return response.data.data.encryptionKey;
}

module.exports = {
  vault,
  storeEncryptionKey,
  getEncryptionKey
};
