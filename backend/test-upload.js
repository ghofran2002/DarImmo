// backend/test-upload.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const FormData = require('form-data');

// ⚠️ ADAPTE CES VALEURS
const API_URL = 'http://localhost:5000/api'; // ton port réel
const EMAIL = 'saif@gmail.com';           // un compte existant
const PASSWORD = 'saif1234';                 // son mot de passe
const IMAGE_PATH = path.join(__dirname, 'test-image.jpg'); // une image locale

(async () => {
  try {
    // 1) Vérifier que l'image existe
    if (!fs.existsSync(IMAGE_PATH)) {
      console.error('❌ Image introuvable :', IMAGE_PATH);
      console.error('   Place une image .jpg à côté de ce script et renomme-la test-image.jpg');
      process.exit(1);
    }
    console.log('✅ Image trouvée :', IMAGE_PATH, `(${fs.statSync(IMAGE_PATH).size} bytes)`);

    // 2) Login
    console.log('\n📡 Login...');
    const loginRes = await axios.post(`${API_URL}/auth/login`, { email: EMAIL, password: PASSWORD });
    const token = loginRes.data?.data?.token || loginRes.data?.token;
    if (!token) {
      console.error('❌ Pas de token dans la réponse :', JSON.stringify(loginRes.data, null, 2));
      process.exit(1);
    }
    console.log('✅ Token OK :', token.slice(0, 30) + '...');

    // 3) Créer l'annonce avec image
    console.log('\n📡 POST /properties avec 1 image...');
    const form = new FormData();
    form.append('title', 'Test script node');
    form.append('description', 'Description de test via script node pour valider l upload');
    form.append('price', '100');
    form.append('type', 'apartment');
    form.append('transactionType', 'sale');
    form.append('city', 'Tunis');
    form.append('address', 'Rue test');
    form.append('surface', '50');
    form.append('location[coordinates][0]', '10.18');
    form.append('location[coordinates][1]', '36.80');
    form.append('images', fs.createReadStream(IMAGE_PATH));

    console.log('   FormData headers:', form.getHeaders());

    const createRes = await axios.post(`${API_URL}/properties`, form, {
      headers: { ...form.getHeaders(), Authorization: `Bearer ${token}` },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    });

    console.log('\n✅ Réponse HTTP', createRes.status);
    console.log(JSON.stringify(createRes.data, null, 2));

    const images = createRes.data?.data?.property?.images;
    if (Array.isArray(images) && images.length > 0) {
      console.log('\n🎉 SUCCÈS : images enregistrées :', images.length);
      images.forEach((img, i) => console.log(`   [${i}] ${img.url} | publicId: ${img.publicId}`));
    } else {
      console.log('\n❌ ÉCHEC : images =', images);
      console.log('   → Le backend reçoit 201 mais n’enregistre pas les images.');
    }
  } catch (err) {
    console.error('\n❌ ERREUR :');
    if (err.response) {
      console.error('Status:', err.response.status);
      console.error('Data:', JSON.stringify(err.response.data, null, 2));
    } else {
      console.error(err.message);
    }
  }
})();