const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

/**
 * Middleware protect — vérifie le JWT et attache l'utilisateur à req.user.
 *
 * Flow :
 *  1. Lit le header Authorization: "Bearer <token>"
 *  2. Vérifie la signature et la version de session du token
 *  3. Charge l'utilisateur depuis la DB
 *  4. Attache req.user = user
 *  5. Passe au controller suivant
 *
 * En cas d'erreur → 401 Unauthorized.
 */
const authenticate = async (req, res, next, optional = false) => {
  const authorization = req.headers.authorization;
  if (!authorization && optional) return next();

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Non autorisé : token manquant',
      errors: [],
    });
  }

  let decoded;
  try {
    decoded = jwt.verify(authorization.slice(7), process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Token invalide ou expiré',
      errors: [],
    });
  }

  if (!decoded || typeof decoded !== 'object' || !decoded.id) {
    return res.status(401).json({
      success: false,
      message: 'Token invalide ou expiré',
      errors: [],
    });
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Utilisateur introuvable',
      errors: [],
    });
  }

  if (user.isBlocked) {
    return res.status(403).json({
      success: false,
      message: 'Ce compte est bloqué',
      errors: [],
    });
  }

  if ((decoded.tokenVersion ?? 0) !== (user.tokenVersion ?? 0)) {
    return res.status(401).json({
      success: false,
      message: 'Session expirée. Veuillez vous reconnecter.',
      errors: [],
    });
  }

  req.user = user;
  return next();
};

const protect = asyncHandler((req, res, next) =>
  authenticate(req, res, next),
);

const optionalProtect = asyncHandler((req, res, next) =>
  authenticate(req, res, next, true),
);

/**
 * Middleware authorize — vérifie que l'utilisateur a un rôle autorisé.
 * À utiliser APRÈS protect.
 *
 * Usage : router.delete('/:id', protect, authorize('admin'), controller)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Non autorisé',
        errors: [],
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Accès refusé : rôle '${req.user.role}' non autorisé`,
        errors: [],
      });
    }

    next();
  };
};

module.exports = { protect, optionalProtect, authorize };