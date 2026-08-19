import CryptoJS from 'crypto-js';

// Define a static salt for derivation (since we want users with the same room name to derive the same key)
// In a true zero-knowledge setup, the salt would be shared out of band, but for this LAN chat, 
// using a static salt + the room key prevents simple rainbow table attacks on the room name itself.
const SALT = CryptoJS.enc.Hex.parse('a1b2c3d4e5f60718293a4b5c6d7e8f90');

/**
 * Derives a stronger key from the simple room name/password
 */
export const deriveKey = (password) => {
  return CryptoJS.PBKDF2(password, SALT, {
    keySize: 256 / 32,
    iterations: 1000
  });
};

/**
 * Encrypts content using AES-256
 */
export const encryptMessage = (content, password) => {
  const key = deriveKey(password);
  // CryptoJS.AES generates a random IV automatically and prepends it in OpenSSL format
  const encrypted = CryptoJS.AES.encrypt(content, key, {
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });
  return encrypted.toString();
};

/**
 * Decrypts AES-256 content
 */
export const decryptMessage = (ciphertext, password) => {
  try {
    const key = deriveKey(password);
    const decrypted = CryptoJS.AES.decrypt(ciphertext, key, {
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7
    });
    const result = decrypted.toString(CryptoJS.enc.Utf8);
    return result || null;
  } catch (error) {
    console.error("Decryption failed. Incorrect key or corrupted message.");
    return null;
  }
};
