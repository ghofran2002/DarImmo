// backend/seed-10-users-10-properties.js
require('dotenv').config();
const mongoose = require('mongoose');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');
const User = require('./models/User'); // Chemin vers ton modèle User

const API_URL = 'http://localhost:5000/api';

// 1. Définition des 10 utilisateurs (avec le rôle "agent" qui est valide)
const USERS = [
  { name: "Ahmed Ben Ali", email: "ahmed@darimmo.tn", password: "Password123!", role: "user" },
  { name: "Sonia Trabelsi", email: "sonia@darimmo.tn", password: "Password123!", role: "user" },
  { name: "Karim Mansour", email: "karim@darimmo.tn", password: "Password123!", role: "user" },
  { name: "Ines Bouazizi", email: "ines@darimmo.tn", password: "Password123!", role: "agent" },
  { name: "Mehdi Gharbi", email: "mehdi@darimmo.tn", password: "Password123!", role: "agent" },
  { name: "Nour Jlassi", email: "nour@darimmo.tn", password: "Password123!", role: "agent" },
  { name: "Youssef Sassi", email: "youssef@darimmo.tn", password: "Password123!", role: "agent" },
  { name: "Rania Khelifi", email: "rania@darimmo.tn", password: "Password123!", role: "agent" },
  { name: "Bilel Ouali", email: "bilel@darimmo.tn", password: "Password123!", role: "agent" },
  { name: "Salma Chaabane", email: "salma@darimmo.tn", password: "Password123!", role: "agent" }
];

// 2. Définition des 10 annonces (1 par utilisateur)
const PROPERTIES = [
  { title: 'Villa de luxe à Gammarth', price: 1500000, type: 'villa', transactionType: 'sale', city: 'Gammarth', address: 'Les Côtes de Carthage', surface: 350, rooms: 6, bedrooms: 4, bathrooms: 3, lng: 10.296, lat: 36.917, img: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80' },
  { title: 'Appartement moderne au Lac 2', price: 2500, type: 'apartment', transactionType: 'rent', city: 'Tunis', address: 'Lac 2', surface: 120, rooms: 3, bedrooms: 2, bathrooms: 2, lng: 10.276, lat: 36.834, img: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=80' },
  { title: 'Maison traditionnelle à Sidi Bou Saïd', price: 850000, type: 'house', transactionType: 'sale', city: 'Sidi Bou Saïd', address: 'Rue Habib Thameur', surface: 200, rooms: 5, bedrooms: 3, bathrooms: 2, lng: 10.342, lat: 36.870, img: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=80' },
  { title: 'Studio meublé à La Marsa', price: 900, type: 'studio', transactionType: 'rent', city: 'La Marsa', address: 'Avenue Habib Bourguiba', surface: 40, rooms: 1, bedrooms: 1, bathrooms: 1, lng: 10.324, lat: 36.878, img: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80' },
  { title: 'Terrain constructible à Hammamet', price: 300000, type: 'land', transactionType: 'sale', city: 'Hammamet', address: 'Zone touristique', surface: 500, rooms: 0, bedrooms: 0, bathrooms: 0, lng: 10.616, lat: 36.400, img: 'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800&q=80' },
  { title: 'Bureau équipé aux Berges du Lac', price: 4000, type: 'office', transactionType: 'rent', city: 'Tunis', address: 'Rue du Lac Turkana', surface: 250, rooms: 4, bedrooms: 0, bathrooms: 2, lng: 10.281, lat: 36.835, img: 'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800&q=80' },
  { title: 'Duplex vue mer à Bizerte', price: 450000, type: 'apartment', transactionType: 'sale', city: 'Bizerte', address: 'Corniche', surface: 160, rooms: 4, bedrooms: 3, bathrooms: 2, lng: 9.873, lat: 37.274, img: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=800&q=80' },
  { title: 'Villa avec jardin à Nabeul', price: 600000, type: 'villa', transactionType: 'sale', city: 'Nabeul', address: 'Route de Beni Khalled', surface: 280, rooms: 5, bedrooms: 4, bathrooms: 3, lng: 10.735, lat: 36.456, img: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80' },
  { title: 'Appartement S+2 à Monastir', price: 180000, type: 'apartment', transactionType: 'sale', city: 'Monastir', address: 'Avenue de l\'Indépendance', surface: 90, rooms: 3, bedrooms: 2, bathrooms: 1, lng: 10.826, lat: 35.777, img: 'https://images.unsplash.com/photo-1600573472592-401b489a3cdc?w=800&q=80' },
  { title: 'Maison de campagne à Béja', price: 1200, type: 'house', transactionType: 'rent', city: 'Béja', address: 'Route de Testour', surface: 150, rooms: 4, bedrooms: 3, bathrooms: 2, lng: 9.180, lat: 36.725, img: 'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800&q=80' }
];

// Fonction pour télécharger l'image
async function downloadImage(url, filepath) {
  const response = await axios({ url, responseType: 'stream' });
  return new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(filepath);
    response.data.pipe(writer);
    writer.on('finish', resolve);
    writer.on('error', reject);
  });
}

(async () => {
  try {
    // --- PARTIE 1 : CRÉATION DES UTILISATEURS EN BASE ---
    console.log('🔌 Connexion à MongoDB pour créer les utilisateurs...');
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/darimmo');

    for (const userData of USERS) {
      const exists = await User.findOne({ email: userData.email });
      if (!exists) {
        const user = new User(userData);
        await user.save();
        console.log(`✅ Utilisateur créé : ${userData.email}`);
      } else {
        console.log(`⚠️ Utilisateur déjà existant : ${userData.email}`);
      }
    }
    await mongoose.disconnect();
    console.log('🔌 Déconnecté de MongoDB.\n');

    // --- PARTIE 2 : CRÉATION DES ANNONCES VIA L'API ---
    console.log('🚀 Début de la création des annonces...\n');

    for (let i = 0; i < USERS.length; i++) {
      const user = USERS[i];
      const prop = PROPERTIES[i];

      try {
        // Connexion de l'utilisateur
        const loginRes = await axios.post(`${API_URL}/auth/login`, { email: user.email, password: user.password });
        const token = loginRes.data?.data?.token || loginRes.data?.token;
        
        console.log(`👤 Connecté : ${user.email}`);
        console.log(`   ⏳ Création de l'annonce : ${prop.title}`);

        // Téléchargement de l'image
        const tempImagePath = path.join(__dirname, `temp_seed_${Date.now()}_${i}.jpg`);
        await downloadImage(prop.img, tempImagePath);

        // Préparation de la requête
        const form = new FormData();
        form.append('title', prop.title);
        form.append('description', `Superbe bien situé à ${prop.city}. Idéal pour vivre ou investir.`);
        form.append('price', prop.price.toString());
        form.append('type', prop.type);
        form.append('transactionType', prop.transactionType);
        form.append('city', prop.city);
        form.append('address', prop.address);
        form.append('surface', prop.surface.toString());
        form.append('rooms', prop.rooms.toString());
        form.append('bedrooms', prop.bedrooms.toString());
        form.append('bathrooms', prop.bathrooms.toString());
        form.append('location[coordinates][0]', prop.lng.toString());
        form.append('location[coordinates][1]', prop.lat.toString());
        form.append('images', fs.createReadStream(tempImagePath));

        // Envoi
        await axios.post(`${API_URL}/properties`, form, {
          headers: { ...form.getHeaders(), Authorization: `Bearer ${token}` },
          maxBodyLength: Infinity,
          maxContentLength: Infinity
        });

        console.log(`   ✅ Annonce créée pour ${user.email}`);
        fs.unlinkSync(tempImagePath);
      } catch (err) {
        console.error(`   ❌ Erreur pour ${user.email} :`, err.response?.data?.message || err.message);
      }
    }

    console.log('\n🎉 SUCCÈS TOTAL : 10 utilisateurs et 10 annonces ont été créés !');
  } catch (err) {
    console.error('\n❌ Erreur globale :', err.message);
  }
})();