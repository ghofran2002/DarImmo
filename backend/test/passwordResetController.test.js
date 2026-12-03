const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');

process.env.JWT_SECRET = 'password-reset-controller-test-secret';
process.env.JWT_EXPIRES_IN = '1h';

const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const emailService = require('../services/passwordResetEmailService');
const {
  forgotPassword,
  verifyResetCode,
  resetPassword,
  login,
} = require('../controllers/authController');

function matches(record, query) {
  if (!record) return false;
  return Object.entries(query).every(([key, condition]) => {
    const actual = record[key];
    if (
      condition &&
      typeof condition === 'object' &&
      !(condition instanceof Date)
    ) {
      return Object.entries(condition).every(([operator, value]) => {
        switch (operator) {
          case '$gt':
            return new Date(actual).getTime() > new Date(value).getTime();
          case '$lt':
            return actual < value;
          case '$ne':
            return actual !== value;
          default:
            return false;
        }
      });
    }
    return actual === condition || (actual == null && condition == null);
  });
}

function applyUpdate(record, update) {
  if (update.$set) Object.assign(record, update.$set);
  if (update.$inc) {
    for (const [field, value] of Object.entries(update.$inc)) {
      record[field] = (record[field] || 0) + value;
    }
  }
}

function invoke(handler, body) {
  return new Promise((resolve, reject) => {
    const response = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        resolve({ status: this.statusCode, body: data });
        return this;
      },
    };
    handler({ body }, response, reject);
  });
}

test('password reset verifies OTP, expires and consumes tokens, and preserves login', async (t) => {
  const originals = {
    findUser: User.findOne,
    findReset: PasswordReset.findOne,
    findOneAndUpdate: PasswordReset.findOneAndUpdate,
    updateOne: PasswordReset.updateOne,
    deleteOne: PasswordReset.deleteOne,
    isConfigured: emailService.isConfigured,
    sendCode: emailService.sendPasswordResetCode,
    sendGoogleNotice: emailService.sendGoogleSignInNotice,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN,
  };
  const state = {
    reset: null,
    sentCodes: [],
    googleNotices: 0,
    user: {
      _id: 'user-1',
      name: 'Test User',
      email: 'person@example.com',
      password: await bcrypt.hash('OldPassword1', 10),
      phone: '',
      role: 'user',
      tokenVersion: 0,
      avatar: null,
      createdAt: new Date(),
      isBlocked: false,
      async matchPassword(password) {
        return bcrypt.compare(password, this.password);
      },
      async save() {
        this.password = await bcrypt.hash(this.password, 10);
      },
    },
  };

  t.after(() => {
    User.findOne = originals.findUser;
    PasswordReset.findOne = originals.findReset;
    PasswordReset.findOneAndUpdate = originals.findOneAndUpdate;
    PasswordReset.updateOne = originals.updateOne;
    PasswordReset.deleteOne = originals.deleteOne;
    emailService.isConfigured = originals.isConfigured;
    emailService.sendPasswordResetCode = originals.sendCode;
    emailService.sendGoogleSignInNotice = originals.sendGoogleNotice;
    if (originals.jwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originals.jwtSecret;
    if (originals.jwtExpiresIn === undefined) delete process.env.JWT_EXPIRES_IN;
    else process.env.JWT_EXPIRES_IN = originals.jwtExpiresIn;
  });

  User.findOne = (query) => ({
    select: async () =>
      state.user?.email === query.email ? state.user : null,
  });
  PasswordReset.findOne = (query) => ({
    select: async () =>
      state.reset?.email === query.email ? state.reset : null,
  });
  PasswordReset.findOneAndUpdate = async (query, update, options = {}) => {
    if (options.upsert && !state.reset) {
      state.reset = {
        _id: 'reset-1',
        email: query.email,
        failedAttempts: 0,
        verifiedAt: null,
      };
    }
    if (!matches(state.reset, query)) return null;
    const previous = { ...state.reset };
    applyUpdate(state.reset, update);
    return options.new ? state.reset : previous;
  };
  PasswordReset.updateOne = async (query, update) => {
    if (matches(state.reset, query)) applyUpdate(state.reset, update);
  };
  PasswordReset.deleteOne = async (query) => {
    if (state.reset?._id === query._id) state.reset = null;
  };
  emailService.isConfigured = () => true;
  emailService.sendPasswordResetCode = async (email, otp) => {
    assert.equal(email, state.user.email);
    state.sentCodes.push(otp);
  };
  emailService.sendGoogleSignInNotice = async () => {
    state.googleNotices++;
  };

  const request = () =>
    invoke(forgotPassword, { email: ' PERSON@example.com ' });
  const verify = (code) =>
    invoke(verifyResetCode, { email: 'person@example.com', code });

  const requested = await request();
  assert.equal(requested.status, 200);
  assert.deepEqual(requested.body.data, {});
  assert.equal(state.sentCodes.length, 1);
  assert.match(state.sentCodes[0], /^\d{6}$/);
  assert.notEqual(state.reset.otpHash, state.sentCodes[0]);
  assert.equal(
    state.reset.expiresAt.getTime() - state.reset.lastRequestedAt.getTime(),
    5 * 60 * 1000,
  );

  const otp = state.sentCodes[0];
  assert.equal((await request()).status, 200);
  assert.equal(state.sentCodes.length, 1);
  const wrongOtp = otp === '000000' ? '000001' : '000000';
  const wrongAttempt = await verify(wrongOtp);
  assert.equal(wrongAttempt.status, 400);
  assert.equal(state.reset.failedAttempts, 1);

  const verified = await verify(otp);
  assert.equal(verified.status, 200);
  assert.equal(typeof verified.body.data.resetToken, 'string');
  assert.equal('otpHash' in verified.body.data, false);
  assert.equal(state.reset.otpHash, null);
  assert.notEqual(state.reset.resetTokenHash, verified.body.data.resetToken);

  const resetToken = verified.body.data.resetToken;
  const changed = await invoke(resetPassword, {
    email: 'person@example.com',
    resetToken,
    newPassword: 'NewPassword2',
  });
  assert.equal(changed.status, 200);
  assert.equal(await state.user.matchPassword('NewPassword2'), true);
  assert.equal(await state.user.matchPassword('OldPassword1'), false);
  assert.equal(state.user.tokenVersion, 1);
  assert.equal(
    (
      await invoke(login, {
        email: 'person@example.com',
        password: 'NewPassword2',
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await invoke(login, {
        email: 'person@example.com',
        password: 'OldPassword1',
      })
    ).status,
    401,
  );

  const reused = await invoke(resetPassword, {
    email: 'person@example.com',
    resetToken,
    newPassword: 'AnotherPassword3',
  });
  assert.equal(reused.status, 400);

  state.reset = null;
  await request();
  const expiredOtp = state.sentCodes.at(-1);
  state.reset.expiresAt = new Date(Date.now() - 1);
  assert.equal((await verify(expiredOtp)).status, 400);

  state.reset = null;
  await request();
  const lockedOtp = state.sentCodes.at(-1);
  const wrongLockOtp = lockedOtp === '000000' ? '000001' : '000000';
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal((await verify(wrongLockOtp)).status, 400);
  }
  assert.equal(state.reset.failedAttempts, 5);
  assert.equal((await verify(lockedOtp)).status, 400);

  state.user = null;
  const unknownAccount = await request();
  assert.equal(unknownAccount.status, 200);
  assert.equal(unknownAccount.body.message, requested.body.message);

  state.user = { _id: 'google-user', email: 'person@example.com' };
  const googleAccount = await request();
  assert.equal(googleAccount.status, 200);
  assert.equal(googleAccount.body.message, requested.body.message);
  assert.equal(state.googleNotices, 1);
});
