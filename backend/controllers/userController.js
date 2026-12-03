const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({
    success: true,
    message: 'Profil récupéré avec succès',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        city: user.city,
        about: user.about,
        role: user.role,
        avatar: user.avatar,
        language: user.language,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.phone !== undefined) user.phone = req.body.phone;
  if (req.body.address !== undefined) user.address = req.body.address;
  if (req.body.city !== undefined) user.city = req.body.city;
  if (req.body.about !== undefined) user.about = req.body.about;
  if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
  if (req.body.language !== undefined) {
    if (!['fr', 'en', 'ar'].includes(req.body.language)) {
      return res.status(400).json({ success: false, message: 'Langue invalide', errors: [] });
    }
    user.language = req.body.language;
  }
  await user.save();
  res.status(200).json({
    success: true,
    message: 'Profil mis à jour avec succès',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        city: user.city,
        about: user.about,
        role: user.role,
        avatar: user.avatar,
        language: user.language,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    },
  });
});

const updatePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    return res.status(401).json({ success: false, message: 'Mot de passe actuel incorrect', errors: [] });
  }
  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  res.status(200).json({
    success: true,
    message: 'Mot de passe mis à jour avec succès',
    data: { token: generateToken(user._id, user.role, user.tokenVersion) },
  });
});

module.exports = { getProfile, updateProfile, updatePassword };