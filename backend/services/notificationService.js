const Notification = require('../models/Notification');
const User = require('../models/User');

const isExpoPushToken = (token) =>
  token.startsWith('ExponentPushToken[') || token.startsWith('ExpoPushToken[');

const toStringData = (data) =>
  Object.fromEntries(
    Object.entries(data).flatMap(([key, value]) =>
      value === null || value === undefined ? [] : [[key, String(value)]]
    )
  );

const localizePayload = (language, payload) => {
  const title = payload.type === 'message'
    ? { fr: 'Nouveau message', en: 'New message', ar: 'رسالة جديدة' }[language]
    : payload.type === 'property_approved'
      ? { fr: 'Annonce approuvée', en: 'Listing approved', ar: 'تمت الموافقة على الإعلان' }[language]
      : payload.type === 'property_rejected'
        ? { fr: 'Annonce rejetée', en: 'Listing rejected', ar: 'تم رفض الإعلان' }[language]
        : payload.title;
  const body = payload.type === 'message'
    ? {
        fr: `${payload.data?.senderName || ''} vous a envoyé un message.`,
        en: `${payload.data?.senderName || ''} sent you a message.`,
        ar: `${payload.data?.senderName || ''} أرسل إليك رسالة.`,
      }[language]
    : payload.type === 'property_approved'
      ? {
          fr: `Votre annonce "${payload.data?.propertyTitle || ''}" a été approuvée.`,
          en: `Your listing "${payload.data?.propertyTitle || ''}" was approved.`,
          ar: `تمت الموافقة على إعلانك "${payload.data?.propertyTitle || ''}".`,
        }[language]
      : payload.type === 'property_rejected'
        ? {
            fr: `Votre annonce "${payload.data?.propertyTitle || ''}" a été rejetée.`,
            en: `Your listing "${payload.data?.propertyTitle || ''}" was rejected.`,
            ar: `تم رفض إعلانك "${payload.data?.propertyTitle || ''}".`,
          }[language]
        : payload.body;
  return { ...payload, title, body };
};

const sendExpoPushNotifications = async (tokens, payload) => {
  for (let offset = 0; offset < tokens.length; offset += 100) {
    const messages = tokens.slice(offset, offset + 100).map((token) => ({
      to: token,
      sound: 'default',
      title: payload.title,
      body: payload.body,
      data: toStringData({ type: payload.type, ...payload.data }),
    }));
    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    });
    if (!response.ok) {
      throw new Error(`Expo Push API returned HTTP ${response.status}`);
    }

    const result = await response.json();
    const failures = (result.data || []).filter((ticket) => ticket.status === 'error');
    if (failures.length > 0) {
      console.error(`❌ Expo push: ${failures.length} notification(s) failed`);
    }
  }
};

/**
 * Envoie une notification (MongoDB + Push si configuré).
 */
const sendPushNotification = async (userId, payload) => {
  try {
    const user = await User.findById(userId).select('fcmTokens language');
    const localizedPayload = localizePayload(user?.language || 'fr', payload);

    // 1. Sauvegarder dans MongoDB (pour l'historique dans l'app)
    const notification = await Notification.create({
      user: userId,
      type: localizedPayload.type,
      title: localizedPayload.title,
      message: localizedPayload.body,
      data: localizedPayload.data || {},
    });

    // 2. Récupérer les tokens d'appareil de l'utilisateur
    if (!user || !user.fcmTokens || user.fcmTokens.length === 0) {
      console.log(`ℹ️ Aucun token d'appareil pour ${userId}. Notification sauvegardée en base.`);
      return notification;
    }

    const expoTokens = user.fcmTokens
      .map((deviceToken) => deviceToken.token)
      .filter(isExpoPushToken);

    if (expoTokens.length > 0) {
      try {
        await sendExpoPushNotifications(expoTokens, localizedPayload);
        console.log(`✅ Expo push envoyé : ${expoTokens.length} appareil(s)`);
      } catch (err) {
        console.error('❌ Erreur Expo Push:', err.message);
      }
    }

    return notification;
  } catch (error) {
    console.error('❌ Erreur notificationService:', error.message);
    return null;
  }
};

module.exports = { sendPushNotification };