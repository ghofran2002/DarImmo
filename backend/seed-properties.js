// backend/seed-properties.js
require('dotenv').config();
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const API_URL = 'http://localhost:5000/api';
const EMAIL = 'admin@darimmo.tn';
const PASSWORD = 'admin1234'; // ⚠️ Vérifie que c'est bien le mot de passe

// Liste de 10 images libres de droits depuis Unsplash
const IMAGE_URLS = [
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=800&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?w=800&q=80',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=800&q=80',
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800&q=80',
  'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=800&q=80',
  'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?w=800&q=80',
  'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=800&q=80',
  'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=800&q=80',
  'https://images.unsplash.com/photo-1600573472592-401b489a3cdc?w=800&q=80',
  'https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800&q=80'
];

const PROPERTIES_DATA = [
  { title: 'Villa de luxe à Gammarth', description: 'Magnifique villa avec piscine et vue sur mer, idéale pour une famille.', price: 1500000, type: 'villa', transactionType: 'sale', city: 'Gammarth', address: 'Les Côtes de Carthage', surface: 350, rooms: 6, bedrooms: 4, bathrooms: 3, lng: 10.296, lat: 36.917 },
  { title: 'Appartement moderne au Lac 2', description: 'Appartement haut standing au cœur du quartier d\'affaires, très lumineux.', price: 2500, type: 'apartment', transactionType: 'rent', city: 'Tunis', address: 'Lac 2', surface: 120, rooms: 3, bedrooms: 2, bathrooms: 2, lng: 10.276, lat: 36.834 },
  { title: 'Maison traditionnelle à Sidi Bou Saïd', description: 'Charme authentique avec vue imprenable sur le golfe, à rénover.', price: 850000, type: 'house', transactionType: 'sale', city: 'Sidi Bou Saïd', address: 'Rue Habib Thameur', surface: 200, rooms: 5, bedrooms: 3, bathrooms: 2, lng: 10.342, lat: 36.870 },
  { title: 'Studio meublé à La Marsa', description: 'Parfait pour étudiant, proche des commodités et de la plage.', price: 900, type: 'studio', transactionType: 'rent', city: 'La Marsa', address: 'Avenue Habib Bourguiba', surface: 40, rooms: 1, bedrooms: 1, bathrooms: 1, lng: 10.324, lat: 36.878 },
  { title: 'Terrain constructible à Hammamet', description: 'Superbe parcelle de 500m² dans une zone résidentielle calme.', price: 300000, type: 'land', transactionType: 'sale', city: 'Hammamet', address: 'Zone touristique', surface: 500, rooms: 0, bedrooms: 0, bathrooms: 0, lng: 10.616, lat: 36.400 },
  { title: 'Bureau équipé aux Berges du Lac', description: 'Plateau de bureaux de 250m² avec parking, idéal pour startup.', price: 4000, type: 'office', transactionType: 'rent', city: 'Tunis', address: 'Rue du Lac Turkana', surface: 250, rooms: 4, bedrooms: 0, bathrooms: 2, lng: 10.281, lat: 36.835 },
  { title: 'Duplex vue mer à Bizerte', description: 'Duplex de 160m² avec grande terrasse, situé à 5 min de la plage.', price: 450000, type: 'apartment', transactionType: 'sale', city: 'Bizerte', address: 'Corniche', surface: 160, rooms: 4, bedrooms: 3, bathrooms: 2, lng: 9.873, lat: 37.274 },
  { title: 'Villa avec jardin à Nabeul', description: 'Villa spacieuse avec un beau jardin arboré et un garage double.', price: 600000, type: 'villa', transactionType: 'sale', city: 'Nabeul', address: 'Route de Beni Khalled', surface: 280, rooms: 5, bedrooms: 4, bathrooms: 3, lng: 10.735, lat: 36.456 },
  { title: 'Appartement S+2 à Monastir', description: 'Situé en plein centre-ville, proche de la faculté et des commerces.', price: 180000, type: 'apartment', transactionType: 'sale', city: 'Monastir', address: 'Avenue de l\'Indépendance', surface: 90, rooms: 3, bedrooms: 2, bathrooms: 1, lng: 10.826, lat: 35.777 },
  { title: 'Maison de campagne à Béja', description: 'Idéal pour les amoureux de la nature, grand terrain et vue dégagée.', price: 1200, type: 'house', transactionType: 'rent', city: 'Béja', address: 'Route de Testour', surface: 150, rooms: 4, bedrooms: 3, bathrooms: 2, lng: 9.180, lat: 36.725 }
];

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
    // 1. Connexion pour récupérer le token
    console.log('📡 Connexion au compte admin...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, { email: EMAIL, password: PASSWORD });
    const token = loginRes.data?.data?.token || loginRes.data?.token;
    if (!token) throw new Error('Token introuvable. Vérifie les identifiants.');
    console.log('✅ Connecté !');

    // 2. Boucle pour créer les 10 annonces
    for (let i = 0; i < PROPERTIES_DATA.length; i++) {
      const prop = PROPERTIES_DATA[i];
      console.log(`\n⏳ Création de l'annonce ${i + 1}/10 : ${prop.title}`);

      // Téléchargement temporaire de l'image
      const tempImagePath = path.join(__dirname, `temp_img_${i}.jpg`);
      console.log('   ⬇️ Téléchargement de l\'image...');
      await downloadImage(IMAGE_URLS[i], tempImagePath);

      // Préparation du FormData
      const form = new FormData();
      form.append('title', prop.title);
      form.append('description', prop.description);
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

      // Envoi au backend
      const res = await axios.post(`${API_URL}/properties`, form, {
        headers: { ...form.getHeaders(), Authorization: `Bearer ${token}` },
        maxBodyLength: Infinity,
        maxContentLength: Infinity
      });

      console.log(`   ✅ Annonce créée (ID: ${res.data.data.property._id})`);
      
      // Suppression de l'image temporaire
      fs.unlinkSync(tempImagePath);
    }

    console.log('\n🎉 SUCCÈS TOTAL : 10 annonces créées avec images !');
  } catch (err) {
    console.error('\n❌ ERREUR :');
    if (err.response) console.error(err.response.data);
    else console.error(err.message);
  }
})();