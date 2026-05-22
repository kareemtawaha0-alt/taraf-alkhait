const crypto = require('crypto');

function makeId(prefix = '') {
  return `${prefix}${crypto.randomBytes(8).toString('hex')}`;
}

function makeLobbyCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function shuffle(input) {
  const arr = [...input];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickUnique(input, count) {
  return shuffle(input).slice(0, count);
}

module.exports = { makeId, makeLobbyCode, shuffle, pickUnique };
