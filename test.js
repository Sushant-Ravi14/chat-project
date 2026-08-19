const CryptoJS = require('crypto-js');

const SALT = CryptoJS.enc.Hex.parse('a1b2c3d4e5f60718293a4b5c6d7e8f90');

const deriveKey = (password) => {
  return CryptoJS.PBKDF2(password, SALT, {
    keySize: 256 / 32,
    iterations: 1000
  });
};

try {
  const content = "hiii";
  const password = "password";
  const key = deriveKey(password);
  
  const encrypted = CryptoJS.AES.encrypt(content, key, {
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });
  console.log("Success:", encrypted.toString());
} catch (e) {
  console.error("Error:", e.message);
}
