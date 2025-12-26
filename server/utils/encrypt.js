const CryptoJS = require('crypto-js');
const config = require('../config/env');

/**
 * Encrypt sensitive data using AES encryption
 * @param {string} plainText - The text to encrypt
 * @returns {string} - Encrypted text
 */
const encrypt = (plainText) => {
  if (!plainText) return null;
  
  try {
    // Use simple string-based encryption (CryptoJS handles key derivation)
    const encrypted = CryptoJS.AES.encrypt(plainText, config.encryptionKey).toString();
    return encrypted;
  } catch (error) {
    console.error('Encryption failed:', error.message);
    return null;
  }
};

/**
 * Decrypt AES encrypted data
 * @param {string} encryptedText - The encrypted text
 * @returns {string} - Decrypted plain text
 */
const decrypt = (encryptedText) => {
  if (!encryptedText) return null;
  
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedText, config.encryptionKey);
    const decrypted = bytes.toString(CryptoJS.enc.Utf8);
    
    if (!decrypted) {
      console.error('Decryption returned empty string');
      return null;
    }
    
    return decrypted;
  } catch (error) {
    console.error('Decryption failed:', error.message);
    return null;
  }
};

module.exports = { encrypt, decrypt };
