const assert = require('node:assert/strict');
const test = require('node:test');

const Property = require('../models/Property');
const app = require('../app');

test('GET /api/properties serializes current and legacy image fields and preserves empty listings', async (t) => {
  const originalFind = Property.find;
  const originalCountDocuments = Property.countDocuments;
  t.after(() => {
    Property.find = originalFind;
    Property.countDocuments = originalCountDocuments;
  });

  const properties = [
    { _id: 'image-array', images: [{ url: 'https://res.cloudinary.com/demo/one.jpg' }] },
    { _id: 'legacy-image', images: [], imageUrl: ' https://cdn.example/two.jpg ' },
    { _id: 'legacy-thumbnail', images: [], thumbnail: '//cdn.example/three.jpg' },
    { _id: 'cloudinary-http', images: [], image: 'http://res.cloudinary.com/demo/four.jpg' },
    { _id: 'without-image', images: [] },
  ];

  Property.find = () => ({
    populate() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit: async () => properties,
  });
  Property.countDocuments = async () => properties.length;

  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  await new Promise((resolve) => server.once('listening', resolve));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/api/properties`);
  assert.equal(response.status, 200);
  const body = await response.json();
  const serialized = body.data.properties;
  assert.equal(serialized.length, properties.length);
  assert.deepEqual(
    serialized.map(({ image, imageUrl, thumbnail }) => [image, imageUrl, thumbnail]),
    [
      ['https://res.cloudinary.com/demo/one.jpg', 'https://res.cloudinary.com/demo/one.jpg', 'https://res.cloudinary.com/demo/one.jpg'],
      ['https://cdn.example/two.jpg', 'https://cdn.example/two.jpg', 'https://cdn.example/two.jpg'],
      ['https://cdn.example/three.jpg', 'https://cdn.example/three.jpg', 'https://cdn.example/three.jpg'],
      ['https://res.cloudinary.com/demo/four.jpg', 'https://res.cloudinary.com/demo/four.jpg', 'https://res.cloudinary.com/demo/four.jpg'],
      [null, null, null],
    ],
  );
  assert.deepEqual(serialized[0].images, properties[0].images);
  assert.deepEqual(serialized[4].images, []);
});
