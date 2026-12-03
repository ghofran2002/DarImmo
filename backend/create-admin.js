// backend/create-admin.js
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const ADMIN = {
  name: "Administrateur DarImmo",
  email: "admin@darimmo.tn",
  password: "admin1234",
  role: "admin", // ✅ Le rôle admin est bien autorisé dans ton modèle
  phone: "20000000",
  city: "Tunis"
};

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/darimmo');
    console.log('✅ Connecté à MongoDB');

    // Vérifier si l'admin existe déjà
    const exists = await User.findOne({ email: ADMIN.email });
    if (exists) {
      console.log('⚠️ Un compte admin avec cet email existe déjà. Suppression de l\'ancien...');
      await User.deleteOne({ email: ADMIN.email });
      console.log('🗑️ Ancien compte supprimé.');
    }

    // Créer le nouveau compte admin
    const admin = new User(ADMIN);
    await admin.save();
    console.log(`✅ Compte admin créé avec succès !`);
    console.log(`   Email : ${ADMIN.email}`);
    console.log(`   Mot de passe : ${ADMIN.password}`);
    console.log(`   Rôle : ${ADMIN.role}`);

  } catch (err) {
    console.error('\n❌ Erreur :');
    if (err.errors) {
      Object.keys(err.errors).forEach(key => {
        console.error(`   - Champ "${key}" : ${err.errors[key].message}`);
      });
    } else {
      console.error(err.message);
    }
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Déconnecté de MongoDB.');
    process.exit(0);
  }
})();