const assert = require('node:assert/strict');
const test = require('node:test');

const Property = require('../models/Property');
const Favorite = require('../models/Favorite');
const { getPropertyById } = require('../controllers/propertyController');

function invoke(handler, user) {
  return new Promise((resolve, reject) => {
    const req = { params: { id: 'property-1' }, user };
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

test('only approved properties or their owner/admin are visible by ID', async (t) => {
  const originalFindById = Property.findById;
  const originalFavoriteFind = Favorite.find;
  t.after(() => {
    Property.findById = originalFindById;
    Favorite.find = originalFavoriteFind;
  });

  const property = {
    _id: 'property-1',
    status: 'pending',
    owner: { _id: 'owner-1', name: 'Owner', email: 'owner@example.com' },
    title: 'Private listing',
    price: 100,
    transactionType: 'sale',
    type: 'apartment',
    images: [],
    location: { coordinates: [10, 36] },
  };
  Property.findById = () => ({ populate: async () => property });
  Favorite.find = () => ({ select: () => ({ lean: async () => [] }) });

  assert.equal((await invoke(getPropertyById)).status, 404);
  assert.equal(
    (await invoke(getPropertyById, { _id: 'other-user', role: 'user' })).status,
    404,
  );
  assert.equal(
    (await invoke(getPropertyById, { _id: 'owner-1', role: 'user' })).status,
    200,
  );
  assert.equal(
    (await invoke(getPropertyById, { _id: 'admin-1', role: 'admin' })).status,
    200,
  );

  property.status = 'approved';
  assert.equal((await invoke(getPropertyById)).status, 200);
});
