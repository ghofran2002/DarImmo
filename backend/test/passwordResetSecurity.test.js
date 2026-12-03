const assert = require('node:assert/strict');
const test = require('node:test');

process.env.JWT_SECRET = 'password-reset-test-secret';
const {
  generateOtp,
  hashOtp,
  generateResetToken,
  hashResetToken,
  safeHashEquals,
} = require('../services/passwordResetSecurity');

test('generates six-digit OTPs and keyed hashes', () => {
  const otp = generateOtp();
  const hash = hashOtp('person@example.com', otp);

  assert.match(otp, /^\d{6}$/);
  assert.equal(hash.length, 64);
  assert.notEqual(hash, otp);
  assert.equal(
    safeHashEquals(hash, hashOtp('person@example.com', otp)),
    true,
  );
  assert.equal(
    safeHashEquals(hash, hashOtp('person@example.com', '000000')),
    otp === '000000',
  );
});

test('creates an unguessable reset token whose stored form is only a hash', () => {
  const token = generateResetToken();
  const hash = hashResetToken('person@example.com', token);

  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(hash.length, 64);
  assert.notEqual(hash, token);
  assert.equal(
    safeHashEquals(hash, hashResetToken('person@example.com', token)),
    true,
  );
});
