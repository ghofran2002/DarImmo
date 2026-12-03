const Property = require('../models/Property');
const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const Favorite = require('../models/Favorite');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const asyncHandler = require('../utils/asyncHandler');
const { sendPushNotification } = require('../services/notificationService');
const mongoose = require('mongoose');
const { serializeProperties, serializeUser } = require('../utils/serializers');

const getAdminDashboard = asyncHandler(async (req, res) => {
  const [userCount, activeCount, pendingCount, rejectedCount, pendingProperties] =
    await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      Property.countDocuments({ status: 'approved' }),
      Property.countDocuments({ status: 'pending' }),
      Property.countDocuments({ status: 'rejected' }),
      Property.find({ status: 'pending' })
        .populate('owner', 'name email')
        .sort({ createdAt: -1 })
        .limit(5),
    ]);

  res.status(200).json({
    success: true,
    message: 'Données du tableau de bord récupérées',
    data: {
      stats: { userCount, activeCount, pendingCount, rejectedCount },
      pendingProperties: serializeProperties(pendingProperties),
    },
  });
});

const getAdminProperties = asyncHandler(async (req, res) => {
  const allowedStatuses = ['pending', 'approved', 'rejected'];
  const status = req.query.status;

  if (status !== undefined && !allowedStatuses.includes(status)) {
    return res.status(400).json({
      success: false,
      message: 'Statut d’annonce invalide',
      errors: [],
    });
  }

  const properties = await Property.find(status ? { status } : {})
    .populate('owner', 'name email')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    message: 'Annonces récupérées',
    data: { count: properties.length, properties: serializeProperties(properties) },
  });
});

// Voir les annonces en attente
const getPendingProperties = asyncHandler(async (req, res) => {
  const properties = await Property.find({ status: 'pending' }).populate('owner', 'name email');
  res.status(200).json({ success: true, message: 'Annonces en attente', data: { count: properties.length, properties } });
});

// Approuver une annonce
const approveProperty = asyncHandler(async (req, res) => {
  const property = await Property.findByIdAndUpdate(req.params.id, { status: 'approved' }, { new: true });
  if (!property) return res.status(404).json({ success: false, message: 'Annonce introuvable', errors: [] });

  await sendPushNotification(property.owner, {
    title: 'Annonce approuvée',
    body: `Votre annonce "${property.title}" a été approuvée.`,
    type: 'property_approved',
    data: { propertyId: property._id, propertyTitle: property.title }
  });

  res.status(200).json({ success: true, message: 'Annonce approuvée', data: { property } });
});

// Rejeter une annonce
const rejectProperty = asyncHandler(async (req, res) => {
  const property = await Property.findByIdAndUpdate(req.params.id, { status: 'rejected' }, { new: true });
  if (!property) return res.status(404).json({ success: false, message: 'Annonce introuvable', errors: [] });

  await sendPushNotification(property.owner, {
    title: 'Annonce rejetée',
    body: `Votre annonce "${property.title}" a été rejetée.`,
    type: 'property_rejected',
    data: { propertyId: property._id, propertyTitle: property.title }
  });

  res.status(200).json({ success: true, message: 'Annonce rejetée', data: { property } });
});

// Voir tous les utilisateurs
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find()
    .select('name email phone role avatar isBlocked createdAt updatedAt')
    .sort({ createdAt: -1 })
    .lean();
  res.status(200).json({
    success: true,
    message: 'Utilisateurs récupérés',
    data: { count: users.length, users: users.map(serializeUser) },
  });
});

const getUserDetails = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Identifiant utilisateur invalide',
      errors: [],
    });
  }

  const user = await User.findById(req.params.id)
    .select('name email phone role avatar isBlocked createdAt updatedAt')
    .lean();
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Utilisateur introuvable',
      errors: [],
    });
  }

  const [propertyCount, favoriteCount] = await Promise.all([
    Property.countDocuments({ owner: user._id }),
    Favorite.countDocuments({ user: user._id }),
  ]);
  res.status(200).json({
    success: true,
    message: 'Profil utilisateur récupéré',
    data: {
      user: serializeUser(user),
      stats: { propertyCount, favoriteCount },
    },
  });
});

const setUserBlocked = asyncHandler(async (req, res) => {
  const { blocked } = req.body;
  if (typeof blocked !== 'boolean') {
    return res.status(400).json({
      success: false,
      message: 'Le champ blocked doit être un booléen',
      errors: [],
    });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Identifiant utilisateur invalide',
      errors: [],
    });
  }
  if (String(req.user._id) === req.params.id) {
    return res.status(400).json({
      success: false,
      message: 'Un administrateur ne peut pas bloquer son propre compte',
      errors: [],
    });
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Utilisateur introuvable',
      errors: [],
    });
  }
  if (user.role === 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Le compte d’un administrateur ne peut pas être bloqué',
      errors: [],
    });
  }

  user.isBlocked = blocked;
  await user.save();
  res.status(200).json({
    success: true,
    message: blocked ? 'Utilisateur bloqué' : 'Utilisateur débloqué',
    data: { user: serializeUser(user) },
  });
});

const deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Identifiant utilisateur invalide',
      errors: [],
    });
  }
  if (String(req.user._id) === req.params.id) {
    return res.status(400).json({
      success: false,
      message: 'Un administrateur ne peut pas supprimer son propre compte',
      errors: [],
    });
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({
      success: false,
      message: 'Utilisateur introuvable',
      errors: [],
    });
  }
  if (user.role === 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Le compte d’un administrateur ne peut pas être supprimé',
      errors: [],
    });
  }

  const propertyIds = await Property.distinct('_id', { owner: user._id });
  await Promise.all([
    Property.deleteMany({ owner: user._id }),
    Favorite.deleteMany({
      $or: [{ user: user._id }, { property: { $in: propertyIds } }],
    }),
    Message.deleteMany({
      $or: [
        { sender: user._id },
        { receiver: user._id },
        { property: { $in: propertyIds } },
      ],
    }),
    Notification.deleteMany({ user: user._id }),
    PasswordReset.deleteMany({ user: user._id }),
  ]);
  await user.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Compte utilisateur supprimé',
    data: { userId: String(user._id) },
  });
});

module.exports = {
  getAdminDashboard,
  getAdminProperties,
  getPendingProperties,
  approveProperty,
  rejectProperty,
  getAllUsers,
  getUserDetails,
  setUserBlocked,
  deleteUser,
};