const crypto = require('crypto');

const OTP_TTL_MS = 5 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function resetHashSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is required for password reset');
  return secret;
}

function generateOtp() {
  return crypto.randomInt(0, 1000000).toString().padStart(6, '0');
}

function hashOtp(email, otp) {
  return crypto
    .createHmac('sha256', resetHashSecret())
    .update(`${email}:${otp}`)
    .digest('hex');
}

function generateResetToken() {
  return crypto.randomBytes(32).toString('base64url');
}

function hashResetToken(email, token) {
  return crypto
    .createHmac('sha256', resetHashSecret())
    .update(`${email}:${token}`)
    .digest('hex');
}

function safeHashEquals(storedHash, candidateHash) {
  if (
    typeof storedHash !== 'string' ||
    !/^[a-f0-9]{64}$/i.test(storedHash) ||
    !/^[a-f0-9]{64}$/i.test(candidateHash)
  ) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(storedHash, 'hex'),
    Buffer.from(candidateHash, 'hex'),
  );
}

module.exports = {
  OTP_TTL_MS,
  RESET_TOKEN_TTL_MS,
  RESEND_COOLDOWN_MS,
  MAX_OTP_ATTEMPTS,
  generateOtp,
  hashOtp,
  generateResetToken,
  hashResetToken,
  safeHashEquals,
};
