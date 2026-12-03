const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();

const {
  sendMessage,
  getConversation,
  getMyConversations,
  getUnreadMessagesCount,
} = require('../controllers/messageController');

const { protect } = require('../middleware/authMiddleware');

const messageReadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 120,
  keyGenerator: (req) => req.user._id.toString(),
  message: {
    success: false,
    message: 'Trop de consultations de messages. Veuillez réessayer plus tard.',
    errors: [],
  },
});

const messageSendLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.user._id.toString(),
  message: {
    success: false,
    message: 'Vous avez envoyé trop de messages. Veuillez patienter une minute.',
    errors: [],
  },
});

router.use(protect);

router.get('/', messageReadLimiter, getMyConversations);
router.get('/unread-count', messageReadLimiter, getUnreadMessagesCount);
router.post('/', messageSendLimiter, sendMessage);
router.get('/:userId', messageReadLimiter, getConversation);

module.exports = router;