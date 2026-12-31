(function (root) {
  'use strict';
  const isNode = typeof module !== 'undefined' && module.exports;
  const cipher = isNode ? require('./cipher.js') : root.HolidayCipher;
  const webCrypto = isNode ? require('node:crypto').webcrypto : root.crypto;
  const algorithm = 'PBKDF2-SHA-256';
  const iterations = 310000;

  async function hashKey(value, check) {
    if (!cipher.isValidKey(value)) throw new Error('Ключ должен быть одним русским словом.');
    if (!check || check.algorithm !== algorithm || !/^[0-9a-f]{32}$/u.test(check.salt) ||
        !Number.isSafeInteger(check.iterations) || check.iterations < 1) {
      throw new Error('Неверный формат проверки ключа.');
    }
    if (!webCrypto || !webCrypto.subtle) throw new Error('Для проверки нужен HTTPS или localhost.');
    const encoded = new TextEncoder().encode(cipher.normalizeKey(value));
    const salt = Uint8Array.from(check.salt.match(/../g), pair => parseInt(pair, 16));
    const material = await webCrypto.subtle.importKey('raw', encoded, 'PBKDF2', false, ['deriveBits']);
    const bits = await webCrypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: check.iterations }, material, 256);
    return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function verifyKey(value, check) {
    if (!check || !/^[0-9a-f]{64}$/u.test(check.hash)) throw new Error('Отсутствует хэш ключа.');
    return (await hashKey(value, check)) === check.hash;
  }

  const api = Object.freeze({ algorithm, iterations, hashKey, verifyKey });
  if (isNode) module.exports = api;
  else root.HolidayVerifier = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
