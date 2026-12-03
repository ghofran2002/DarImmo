const { cloudinary } = require('../config/cloudinary');
const { normalizeImageUrl } = require('./propertyImages');

function mapUploadedImages(files) {
  return files.map((file) => {
    const url = normalizeImageUrl(file.secure_url || file.path);
    const publicId = (file.public_id || file.filename || '').trim();
    if (!url || !url.startsWith('https://') || !publicId) {
      throw new Error('Cloudinary returned incomplete image metadata');
    }
    return { url, publicId };
  });
}

async function deleteCloudinaryImages(images) {
  for (const image of images) {
    const publicId = image?.publicId || image?.public_id;
    if (typeof publicId !== 'string' || !publicId.trim()) continue;

    const result = await cloudinary.uploader.destroy(publicId, {
      invalidate: true,
      resource_type: image.resourceType || image.resource_type || 'image',
    });
    if (!['ok', 'not found'].includes(result?.result)) {
      throw new Error('Cloudinary did not confirm image deletion');
    }
  }
}

function uploadedImagesFromFiles(files) {
  return files.map((file) => ({
    publicId: file.public_id || file.filename,
    resourceType: file.resource_type || 'image',
  }));
}

module.exports = {
  mapUploadedImages,
  deleteCloudinaryImages,
  uploadedImagesFromFiles,
};
