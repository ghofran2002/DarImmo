const express = require('express');
const router = express.Router();
const {
  getAdminDashboard,
  getAdminProperties,
  getPendingProperties,
  approveProperty,
  rejectProperty,
  getAllUsers,
  getUserDetails,
  setUserBlocked,
  deleteUser,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Toutes ces routes nécessitent d'être connecté ET d'avoir le rôle 'admin'
router.use(protect);
router.use(authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/properties', getAdminProperties);
router.get('/properties/pending', getPendingProperties);
router.put('/properties/:id/approve', approveProperty);
router.put('/properties/:id/reject', rejectProperty);
router.get('/users', getAllUsers);
router.get('/users/:id', getUserDetails);
router.put('/users/:id/block', setUserBlocked);
router.delete('/users/:id', deleteUser);

module.exports = router;