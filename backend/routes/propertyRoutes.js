const express = require('express');
const router = express.Router();
const { upload } = require('../config/cloudinary');


const {
  createProperty,
  getMyProperties,
  getAllProperties,
  getPropertyById,
  updateProperty,
  deleteProperty,
  getNearbyProperties,
  requirePropertyOwner,
  uploadImages,
  replacePropertyImages,
  deleteImage,
  
} = require('../controllers/propertyController');

const {
  createPropertyValidator,
  updatePropertyValidator,
} = require('../validators/propertyValidator');

const { protect, optionalProtect } = require('../middleware/authMiddleware');

// Routes publiques
router.get('/', getAllProperties);
router.get('/nearby', getNearbyProperties); 
router.get('/mine', protect, getMyProperties);
router.get('/:id', optionalProtect, getPropertyById);

// Routes privées (authentification requise)

router.post('/', protect, upload.array('images', 5), createPropertyValidator, createProperty);
router.put('/:id', protect, updatePropertyValidator, updateProperty);
router.delete('/:id', protect, deleteProperty);
// Upload d'images (max 5 par requête)
router.post('/:id/images', protect, requirePropertyOwner, upload.array('images', 5), uploadImages);
router.put('/:id/images', protect, requirePropertyOwner, upload.array('images', 5), replacePropertyImages);

// Suppression d'une image spécifique
// Le :publicId doit être encodé dans l'URL (ex: darimmo%2Fproperties%2Fabc123)
router.delete('/:id/images/:publicId', protect, requirePropertyOwner, deleteImage);

module.exports = router;