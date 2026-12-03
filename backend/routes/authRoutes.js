const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');

const {
  register,
  login,
  getMe,
  forgotPassword,
  verifyResetCode,
  resetPassword,
} = require('../controllers/authController');
const {
  registerValidator,
  loginValidator,
  forgotPasswordValidator,
  verifyResetCodeValidator,
  resetPasswordValidator,
} = require('../validators/authValidator');
const { protect } = require('../middleware/authMiddleware');

const createPasswordResetLimiter = (limit) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Trop de tentatives. Réessayez plus tard.',
      data: {},
    },
  });

const forgotPasswordLimiter = createPasswordResetLimiter(5);
const verifyResetCodeLimiter = createPasswordResetLimiter(10);
const resetPasswordLimiter = createPasswordResetLimiter(5);

// ============================================
// ROUTES PUBLIQUES
// ============================================

/**
 * POST /api/auth/register
 * Inscription d'un nouvel utilisateur
 */
router.post('/register', registerValidator, register);

/**
 * POST /api/auth/login
 * Connexion
 */
router.post('/login', loginValidator, login);

/**
 * POST /api/auth/forgot-password
 * Envoyer un code de réinitialisation
 */
router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  forgotPasswordValidator,
  forgotPassword,
);

/**
 * POST /api/auth/verify-reset-code
 * Vérifier l'OTP et remettre un jeton de réinitialisation à usage unique
 */
router.post(
  '/verify-reset-code',
  verifyResetCodeLimiter,
  verifyResetCodeValidator,
  verifyResetCode,
);

/**
 * POST /api/auth/reset-password
 * Réinitialiser le mot de passe avec le jeton à usage unique
 */
router.post(
  '/reset-password',
  resetPasswordLimiter,
  resetPasswordValidator,
  resetPassword,
);

// ============================================
// ROUTES PRIVÉES (nécessitent un JWT)
// ============================================

/**
 * GET /api/auth/me
 * Récupérer le profil de l'utilisateur connecté
 */
router.get('/me', protect, getMe);

module.exports = router;