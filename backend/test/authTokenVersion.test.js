const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');

const originalSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = 'auth-token-version-test-secret';

const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { protect, optionalProtect } = require('../middleware/authMiddleware');
const { updatePassword } = require('../controllers/userController');

function invoke(handler, token) {
  return new Promise((resolve, reject) => {
    const req = {
      headers: token ? { authorization: `Bearer ${token}` } : {},
    };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ status: this.statusCode, body });
      },
    };
    handler(req, res, () => resolve({ status: 200, user: req.user }), reject);
  });
}

function invokePasswordChange(handler) {
  return new Promise((resolve, reject) => {
    const req = {
      user: { _id: 'user-1', role: 'user' },
      body: { currentPassword: 'CurrentPassword1', newPassword: 'NewPassword2' },
    };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        resolve({ status: this.statusCode, body });
      },
    };
    handler(req, res, reject);
  });
}

test('optional authentication keeps public requests anonymous and rejects invalid supplied tokens', async () => {
  const anonymous = await invoke(optionalProtect);
  assert.equal(anonymous.status, 200);
  assert.equal(anonymous.user, undefined);

  const invalid = await invoke(optionalProtect, 'invalid-token');
  assert.equal(invalid.status, 401);
});

test('password changes invalidate old access tokens but accept the new version', async (t) => {
  const originalFindById = User.findById;
  t.after(() => {
    User.findById = originalFindById;
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });

  User.findById = async () => ({
    _id: 'user-1',
    role: 'user',
    tokenVersion: 1,
    isBlocked: false,
  });

  const oldToken = generateToken('user-1', 'user', 0);
  const staleSession = await invoke(protect, oldToken);
  assert.equal(staleSession.status, 401);

  const currentToken = generateToken('user-1', 'user', 1);
  const activeSession = await invoke(protect, currentToken);
  assert.equal(activeSession.status, 200);
  assert.equal(String(activeSession.user._id), 'user-1');
});

test('authenticated password changes increment and return the new token version', async (t) => {
  const originalFindById = User.findById;
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'auth-token-version-test-secret';
  t.after(() => {
    User.findById = originalFindById;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  const user = {
    _id: 'user-1',
    role: 'user',
    tokenVersion: 0,
    async matchPassword() {
      return true;
    },
    async save() {},
  };
  User.findById = () => ({ select: async () => user });

  const result = await invokePasswordChange(updatePassword);
  assert.equal(result.status, 200);
  assert.equal(user.tokenVersion, 1);
  assert.equal(
    jwt.verify(result.body.data.token, process.env.JWT_SECRET).tokenVersion,
    1,
  );
});
