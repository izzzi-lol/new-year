(function (root) {
  'use strict';
  // 33 Russian letters. Punctuation, numbers and Latin text do not advance the key.
  const alphabet = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя';
  const normalizeKey = value => String(value).normalize('NFC').trim().toLocaleLowerCase('ru').replace(/ё/g, 'е');
  const isValidKey = value => /^[а-я]+$/u.test(normalizeKey(value));
  function transform(text, key, direction) {
    const normalized = normalizeKey(key);
    if (!isValidKey(normalized)) throw new Error('Ключ должен быть одним словом на русском языке.');
    const shifts = Array.from(normalized, char => alphabet.indexOf(char));
    let position = 0;
    return Array.from(text, char => {
      const lower = char.toLocaleLowerCase('ru');
      const index = alphabet.indexOf(lower);
      if (index < 0) return char;
      const shift = shifts[position++ % shifts.length];
      const next = alphabet[(index + direction * shift + alphabet.length) % alphabet.length];
      return char === lower ? next : next.toLocaleUpperCase('ru');
    }).join('');
  }
  const api = Object.freeze({ normalizeKey, isValidKey, encrypt: (text, key) => transform(text, key, 1), decrypt: (text, key) => transform(text, key, -1) });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HolidayCipher = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
