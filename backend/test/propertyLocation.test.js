const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('../app');
const Property = require('../models/Property');
const User = require('../models/User');
const { createPropertyValidator } = require('../validators/propertyValidator');

async function validateCreate(body) {
  return new Promise((resolve, reject) => {
    const req = { body };
    const res = {
      statusCode: 200,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        resolve({ statusCode: this.statusCode, data, body: req.body });
      },
    };

    const run = (index) => {
      if (index === createPropertyValidator.length) {
        resolve({ statusCode: res.statusCode, body: req.body });
        return;
      }

      const result = createPropertyValidator[index](req, res, (error) => {
        if (error) {
          reject(error);
          return;
        }
        run(index + 1);
      });
      if (result && typeof result.catch === 'function') result.catch(reject);
    };

    run(0);
  });
}

function propertyInput(city, location) {
  return {
    title: 'Maison à Ras Jebel',
    description: 'Une belle propriété proche des commerces locaux.',
    type: 'house',
    transactionType: 'sale',
    city,
    address: 'Centre-ville',
    price: 180000,
    surface: 120,
    ...(location ? { location } : {}),
  };
}

test('accepts and stores a custom city without GPS coordinates', async () => {
  const result = await validateCreate(propertyInput('  Ras Jebel  '));

  assert.equal(result.statusCode, 200);
  assert.equal(result.body.city, 'Ras Jebel');

  const property = new Property({
    ...result.body,
    owner: new mongoose.Types.ObjectId(),
  });
  await property.validate();
  assert.equal(property.city, 'Ras Jebel');
  assert.equal(property.location, undefined);
});

test('continues to accept an optional selected map location', async () => {
  const result = await validateCreate(
    propertyInput('Menzel Jemil', {
      type: 'Point',
      coordinates: [9.9, 37.2],
    }),
  );

  assert.equal(result.statusCode, 200);
  const property = new Property({
    ...result.body,
    owner: new mongoose.Types.ObjectId(),
  });
  await property.validate();
  assert.deepEqual(property.location.coordinates, [9.9, 37.2]);
});

test('publishes a property with a city outside the suggestions', async (t) => {
  const previousJwtSecret = process.env.JWT_SECRET;
  const originalUserFindById = User.findById;
  const originalPropertyCreate = Property.create;
  const ownerId = new mongoose.Types.ObjectId().toString();
  const propertyId = new mongoose.Types.ObjectId();
  let createdData;

  process.env.JWT_SECRET = 'custom-location-test-secret';
  User.findById = async (id) => ({
    _id: id,
    role: 'user',
    tokenVersion: 0,
    isBlocked: false,
  });
  Property.create = async (data) => {
    createdData = data;
    return { ...data, _id: propertyId, images: [] };
  };

  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    User.findById = originalUserFindById;
    Property.create = originalPropertyCreate;
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
  });
  await new Promise((resolve) => server.once('listening', resolve));

  const response = await fetch(
    `http://127.0.0.1:${server.address().port}/api/properties`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwt.sign(
          { id: ownerId, tokenVersion: 0 },
          process.env.JWT_SECRET,
        )}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(propertyInput('Ras Jebel')),
    },
  );
  const responseBody = await response.json();

  assert.equal(response.status, 201);
  assert.equal(createdData.city, 'Ras Jebel');
  assert.equal(createdData.location, undefined);
  assert.equal(responseBody.data.property.city, 'Ras Jebel');
});
