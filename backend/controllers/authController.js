const User = require('../models/User');
const PasswordReset = require('../models/PasswordReset');
const generateToken = require('../utils/generateToken');
const asyncHandler = require('../utils/asyncHandler');
const passwordResetEmail = require('../services/passwordResetEmailService');
const {
  OTP_TTL_MS,
  RESET_TOKEN_TTL_MS,
  RESEND_COOLDOWN_MS,
  MAX_OTP_ATTEMPTS,
  generateOtp,
  hashOtp,
  generateResetToken,
  hashResetToken,
  safeHashEquals,
} = require('../services/passwordResetSecurity');

const genericResetMessage =
  'Si un compte compatible existe, un code vient d’être envoyé.';
const invalidResetMessage = 'Code invalide ou expiré. Demandez un nouveau code.';

const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email).trim().toLowerCase();
  if (!passwordResetEmail.isConfigured()) {
    return res.status(503).json({
      success: false,
      message: 'Le service email est temporairement indisponible.',
      data: {},
    });
  }

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return res
      .status(200)
      .json({ success: true, message: genericResetMessage, data: {} });
  }

  if (!user.password) {
    try {
      await passwordResetEmail.sendGoogleSignInNotice(email);
    } catch (error) {
      console.error(
        'Password reset email delivery failed',
        error.code || error.name || 'unknown error',
      );
    }
    return res
      .status(200)
      .json({ success: true, message: genericResetMessage, data: {} });
  }

  const now = new Date();
  const existingReset = await PasswordReset.findOne({ email }).select(
    'lastRequestedAt',
  );
  if (
    existingReset?.lastRequestedAt &&
    now.getTime() - existingReset.lastRequestedAt.getTime() <
      RESEND_COOLDOWN_MS
  ) {
    return res
      .status(200)
      .json({ success: true, message: genericResetMessage, data: {} });
  }

  const otp = generateOtp();
  const otpHash = hashOtp(email, otp);
  const reset = await PasswordReset.findOneAndUpdate(
    { email },
    {
      $set: {
        user: user._id,
        otpHash,
        expiresAt: new Date(now.getTime() + OTP_TTL_MS),
        failedAttempts: 0,
        lastRequestedAt: now,
        verifiedAt: null,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  try {
    await passwordResetEmail.sendPasswordResetCode(email, otp);
  } catch (error) {
    await PasswordReset.deleteOne({ _id: reset._id });
    console.error(
      'Password reset email delivery failed',
      error.code || error.name || 'unknown error',
    );
  }

  res
    .status(200)
    .json({ success: true, message: genericResetMessage, data: {} });
});

const verifyResetCode = asyncHandler(async (req, res) => {
  const email = String(req.body.email).trim().toLowerCase();
  const { code } = req.body;
  const now = new Date();
  const reset = await PasswordReset.findOne({ email }).select('+otpHash');

  const invalidCode = () =>
    res.status(400).json({
      success: false,
      message: invalidResetMessage,
      errors: [],
    });

  if (
    !reset ||
    !reset.otpHash ||
    reset.verifiedAt ||
    reset.expiresAt <= now ||
    reset.failedAttempts >= MAX_OTP_ATTEMPTS
  ) {
    return invalidCode();
  }

  const otpHash = hashOtp(email, code);
  if (!safeHashEquals(reset.otpHash, otpHash)) {
    await PasswordReset.updateOne(
      {
        _id: reset._id,
        verifiedAt: null,
        expiresAt: { $gt: now },
        failedAttempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      { $inc: { failedAttempts: 1 } },
    );
    return invalidCode();
  }

  const resetToken = generateResetToken();
  const resetTokenExpiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_MS);
  const claimed = await PasswordReset.findOneAndUpdate(
    {
      _id: reset._id,
      otpHash,
      verifiedAt: null,
      expiresAt: { $gt: now },
      failedAttempts: { $lt: MAX_OTP_ATTEMPTS },
    },
    {
      $set: {
        otpHash: null,
        verifiedAt: now,
        resetTokenHash: hashResetToken(email, resetToken),
        resetTokenExpiresAt,
        expiresAt: resetTokenExpiresAt,
      },
    },
    { new: false },
  );
  if (!claimed) return invalidCode();

  res.status(200).json({
    success: true,
    message: 'Code vérifié',
    data: { resetToken },
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email).trim().toLowerCase();
  const { resetToken, newPassword } = req.body;
  const invalidToken = () =>
    res.status(400).json({
      success: false,
      message: 'Jeton de réinitialisation invalide ou expiré.',
      errors: [],
    });
  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.password) return invalidToken();

  const now = new Date();
  const claimed = await PasswordReset.findOneAndUpdate(
    {
      email,
      user: user._id,
      resetTokenHash: hashResetToken(email, resetToken),
      resetTokenExpiresAt: { $gt: now },
      verifiedAt: { $ne: null },
    },
    {
      $set: {
        otpHash: null,
        verifiedAt: null,
        resetTokenHash: null,
        resetTokenExpiresAt: null,
        expiresAt: now,
      },
    },
    { new: false },
  );
  if (!claimed) return invalidToken();

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Mot de passe modifié avec succès',
    data: {},
  });
});

/**
 * @desc    Inscription d'un nouvel utilisateur
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, role } = req.body;

  // 1. Vérifier si l'email existe déjà
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: 'Un utilisateur avec cet email existe déjà',
      errors: [],
    });
  }

  // 2. Créer l'utilisateur (le password sera hashé par le hook pre('save'))
  const user = await User.create({
    name,
    email,
    password,
    phone: phone || null,
    role: role || 'user', // par défaut 'user'
  });

  // 3. Générer le token
  const token = generateToken(user._id, user.role, user.tokenVersion);

  // 4. Répondre (sans le password — select: false le protège déjà)
  res.status(201).json({
    success: true,
    message: 'Utilisateur créé avec succès',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        createdAt: user.createdAt,
      },
      token,
    },
  });
});

/**
 * @desc    Connexion d'un utilisateur
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // 1. Chercher l'utilisateur AVEC le password (select: false par défaut)
  const user = await User.findOne({ email }).select('+password');

  // 2. Vérifier email + password
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({
      success: false,
      message: 'Email ou mot de passe incorrect',
      errors: [],
    });
  }

  if (user.isBlocked) {
    return res.status(403).json({
      success: false,
      message: 'Ce compte est bloqué. Contactez un administrateur.',
      errors: [],
    });
  }

  // 3. Générer le token
  const token = generateToken(user._id, user.role, user.tokenVersion);

  // 4. Répondre
  res.status(200).json({
    success: true,
    message: 'Connexion réussie',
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
        createdAt: user.createdAt,
      },
      token,
    },
  });
});

/**
 * @desc    Récupérer le profil de l'utilisateur connecté
 * @route   GET /api/auth/me
 * @access  Private (protect)
 */
const getMe = asyncHandler(async (req, res) => {
  // req.user a été attaché par le middleware protect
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
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    },
  });
});

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  verifyResetCode,
  resetPassword,
};