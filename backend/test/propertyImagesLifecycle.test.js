const assert = require('node:assert/strict');
const { Writable } = require('node:stream');
const test = require('node:test');
const jwt = require('jsonwebtoken');

const app = require('../app');
const Property = require('../models/Property');
const User = require('../models/User');
const { cloudinary } = require('../config/cloudinary');

const OWNER_ID = 'owner-image-test';
const OTHER_USER_ID = 'other-image-test';

function imageForm(...names) {
  const form = new FormData();
  for (const name of names) {
    form.append('images', new Blob(['image bytes'], { type: 'image/jpeg' }), name);
  }
  return form;
}

function token(id) {
  return jwt.sign({ id, tokenVersion: 0 }, process.env.JWT_SECRET);
}

async function request(server, path, { method = 'GET', body, userId = OWNER_ID } = {}) {
  return fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token(userId)}`,
      ...(typeof body === 'string' ? { 'Content-Type': 'application/json' } : {}),
    },
    body,
  });
}

test('property image upload, replacement, per-image deletion, and property cleanup use Cloudinary assets', async (t) => {
  const previousJwtSecret = process.env.JWT_SECRET;
  const originalUserFindById = User.findById;
  const originalPropertyCreate = Property.create;
  const originalPropertyFindById = Property.findById;
  const originalUploadStream = cloudinary.uploader.upload_stream;
  const originalDestroy = cloudinary.uploader.destroy;
  const originalCloudName = process.env.CLOUDINARY_CLOUD_NAME;
  let uploadId = 0;
  let createdData;
  let propertyDeleted = false;
  let failCloudinaryDeleteFor;
  const destroyCalls = [];
  const property = {
    _id: 'property-image-test',
    owner: OWNER_ID,
    title: 'Appartement image test',
    description: 'Annonce de test avec plusieurs photos à vérifier.',
    type: 'apartment',
    transactionType: 'sale',
    city: 'Tunis',
    address: 'Centre',
    price: 120000,
    surface: 60,
    location: { type: 'Point', coordinates: [10.18, 36.8] },
    status: 'pending',
    async save() {},
    async deleteOne() { propertyDeleted = true; },
  };

  process.env.JWT_SECRET = 'property-images-test-secret';
  process.env.CLOUDINARY_CLOUD_NAME = 'test-cloud';
  User.findById = async (id) => ({
    _id: id,
    role: 'user',
    tokenVersion: 0,
    isBlocked: false,
  });
  Property.create = async (data) => {
    createdData = data;
    return property;
  };
  Property.findById = async () => property;
  cloudinary.uploader.upload_stream = (_options, callback) =>
    new Writable({
      write(_chunk, _encoding, done) { done(); },
      final(done) {
        uploadId += 1;
        callback(null, {
          secure_url: `https://res.cloudinary.com/test-cloud/image/upload/darimmo/properties/image-${uploadId}.jpg`,
          public_id: `darimmo/properties/image-${uploadId}`,
          resource_type: 'image',
          bytes: 11,
        });
        done();
      },
    });
  cloudinary.uploader.destroy = async (publicId) => {
    destroyCalls.push(publicId);
    if (publicId === failCloudinaryDeleteFor) {
      throw new Error('simulated Cloudinary outage');
    }
    return { result: 'ok' };
  };

  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    User.findById = originalUserFindById;
    Property.create = originalPropertyCreate;
    Property.findById = originalPropertyFindById;
    cloudinary.uploader.upload_stream = originalUploadStream;
    cloudinary.uploader.destroy = originalDestroy;
    if (previousJwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousJwtSecret;
    if (originalCloudName === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
    else process.env.CLOUDINARY_CLOUD_NAME = originalCloudName;
  });
  await new Promise((resolve) => server.once('listening', resolve));

  const createResponse = await request(server, '/api/properties', {
    method: 'POST',
    body: JSON.stringify({
      title: property.title,
      description: property.description,
      price: property.price,
      type: property.type,
      transactionType: property.transactionType,
      city: property.city,
      address: property.address,
      surface: property.surface,
      location: { coordinates: property.location.coordinates },
      images: [{ url: 'https://invalid.example/fake.jpg', publicId: 'untrusted' }],
    }),
  });
  assert.equal(createResponse.status, 201);
  assert.equal(Object.hasOwn(createdData, 'images'), false);

  const unauthorizedUpload = await request(
    server,
    `/api/properties/${property._id}/images`,
    { method: 'POST', body: imageForm('unauthorized.jpg'), userId: OTHER_USER_ID },
  );
  assert.equal(unauthorizedUpload.status, 403);
  assert.equal(uploadId, 0);

  const uploadResponse = await request(
    server,
    `/api/properties/${property._id}/images`,
    { method: 'POST', body: imageForm('living-room.jpg', 'bedroom.jpg') },
  );
  assert.equal(uploadResponse.status, 200);
  assert.deepEqual(property.images.map(({ publicId }) => publicId), [
    'darimmo/properties/image-1',
    'darimmo/properties/image-2',
  ]);
  const uploadedBody = await uploadResponse.json();
  assert.equal(uploadedBody.data.property.images.length, 2);
  assert.equal(
    uploadedBody.data.property.imageUrl,
    'https://res.cloudinary.com/test-cloud/image/upload/darimmo/properties/image-1.jpg',
  );

  failCloudinaryDeleteFor = 'darimmo/properties/image-1';
  const failedImageDeleteResponse = await request(
    server,
    `/api/properties/${property._id}/images/${encodeURIComponent(property.images[0].publicId)}`,
    { method: 'DELETE' },
  );
  assert.equal(failedImageDeleteResponse.status, 502);
  assert.equal(property.images.length, 2);

  failCloudinaryDeleteFor = undefined;
  const deleteImageResponse = await request(
    server,
    `/api/properties/${property._id}/images/${encodeURIComponent(property.images[0].publicId)}`,
    { method: 'DELETE' },
  );
  assert.equal(deleteImageResponse.status, 200);
  assert.deepEqual(destroyCalls, [
    'darimmo/properties/image-1',
    'darimmo/properties/image-1',
  ]);
  assert.deepEqual(property.images.map(({ publicId }) => publicId), [
    'darimmo/properties/image-2',
  ]);

  const replaceResponse = await request(
    server,
    `/api/properties/${property._id}/images`,
    { method: 'PUT', body: imageForm('replacement-a.jpg', 'replacement-b.jpg') },
  );
  assert.equal(replaceResponse.status, 200);
  assert.deepEqual(property.images.map(({ publicId }) => publicId), [
    'darimmo/properties/image-3',
    'darimmo/properties/image-4',
  ]);
  assert.deepEqual(destroyCalls, [
    'darimmo/properties/image-1',
    'darimmo/properties/image-1',
    'darimmo/properties/image-2',
  ]);

  failCloudinaryDeleteFor = 'darimmo/properties/image-3';
  const failedReplaceResponse = await request(
    server,
    `/api/properties/${property._id}/images`,
    { method: 'PUT', body: imageForm('replacement-retry.jpg') },
  );
  assert.equal(failedReplaceResponse.status, 502);
  assert.deepEqual(property.images.map(({ publicId }) => publicId), [
    'darimmo/properties/image-3',
    'darimmo/properties/image-4',
    'darimmo/properties/image-5',
  ]);

  failCloudinaryDeleteFor = undefined;
  const retryReplaceResponse = await request(
    server,
    `/api/properties/${property._id}/images`,
    { method: 'PUT', body: imageForm('replacement-final.jpg') },
  );
  assert.equal(retryReplaceResponse.status, 200);
  assert.deepEqual(property.images.map(({ publicId }) => publicId), [
    'darimmo/properties/image-6',
  ]);
  assert.deepEqual(destroyCalls, [
    'darimmo/properties/image-1',
    'darimmo/properties/image-1',
    'darimmo/properties/image-2',
    'darimmo/properties/image-3',
    'darimmo/properties/image-3',
    'darimmo/properties/image-4',
    'darimmo/properties/image-5',
  ]);

  failCloudinaryDeleteFor = 'darimmo/properties/image-6';
  const failedDeleteResponse = await request(
    server,
    `/api/properties/${property._id}`,
    { method: 'DELETE' },
  );
  assert.equal(failedDeleteResponse.status, 502);
  assert.equal(propertyDeleted, false);
  assert.equal(property.images.length, 1);

  failCloudinaryDeleteFor = undefined;
  const deletePropertyResponse = await request(
    server,
    `/api/properties/${property._id}`,
    { method: 'DELETE' },
  );
  assert.equal(deletePropertyResponse.status, 200);
  assert.equal(propertyDeleted, true);
  assert.deepEqual(destroyCalls, [
    'darimmo/properties/image-1',
    'darimmo/properties/image-1',
    'darimmo/properties/image-2',
    'darimmo/properties/image-3',
    'darimmo/properties/image-3',
    'darimmo/properties/image-4',
    'darimmo/properties/image-5',
    'darimmo/properties/image-6',
    'darimmo/properties/image-6',
  ]);
});
