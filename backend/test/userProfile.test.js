const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../app');
const User = require('../models/User');

test('profile updates keep the existing endpoint and store premium editor fields', async (t) => {
  const previousJwtSecret = process.env.JWT_SECRET;
  const originalFindById = User.findById;
  const user = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Avant',
    email: 'profile@example.test',
    phone: '20123456',
    address: '',
    city: '',
    about: '',
    avatar: null,
    role: 'user',
    language: 'fr',
    tokenVersion: 0,
    isBlocked: false,
    async save() {},
  };

  process.env.JWT_SECRET = 'profile-update-test-secret';
  User.findById = async () => user;

  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    User.findById = originalFindById;
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
  });
  await new Promise((resolve) => server.once('listening', resolve));

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/users/profile`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${jwt.sign(
          { id: user._id.toString(), tokenVersion: 0 },
          process.env.JWT_SECRET,
        )}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Nouveau Nom',
        phone: '',
        address: '12 Avenue de la Liberté',
        city: 'Ras Jebel',
        about: 'Passionné par les belles propriétés.',
        avatar: 'https://images.example.com/profile.jpg',
      }),
    },
  );
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(user.name, 'Nouveau Nom');
  assert.equal(user.phone, '');
  assert.equal(user.address, '12 Avenue de la Liberté');
  assert.equal(user.city, 'Ras Jebel');
  assert.equal(user.about, 'Passionné par les belles propriétés.');
  assert.equal(body.data.user.avatar, 'https://images.example.com/profile.jpg');
});
