import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Alert as NativeAlert,
  I18nManager,
  Platform,
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { hasSession, updateUserLanguage } from './api';

export type Language = 'fr' | 'en' | 'ar';

const storageKey = 'darimmo.language';
let activeLanguage: Language = 'fr';

const en: Record<string, string> = {
  'Pas de connexion internet': 'No internet connection',
  Accueil: 'Home', Carte: 'Map', Messages: 'Messages', Profil: 'Profile',
  'Tunis, Tunisie': 'Tunis, Tunisia', 'Trouvez votre chez-vous': 'Find your new home',
  'Ville, quartier, adresse': 'City, district, address', Acheter: 'Buy', Louer: 'Rent',
  'Rechercher une annonce par ville ou quartier': 'Search listings by city or district',
  'Effacer la recherche': 'Clear search',
  Rechercher: 'Search',
  Appartement: 'Apartment', Villa: 'Villa', Terrain: 'Land', Local: 'Commercial space',
  'Près de vous': 'Near you', 'Voir tout': 'See all', 'Aucun bien pour le moment': 'No properties yet',
  'Récemment ajoutés': 'Recently added', 'Mes annonces': 'My listings', 'Mes favoris': 'My favorites',
  'Mes messages': 'My messages', Notifications: 'Notifications', Langue: 'Language',
  Français: 'French', 'Mode sombre': 'Dark mode', 'Modifier le profil': 'Edit profile',
  'Se déconnecter': 'Log out', 'Notifications indisponibles': 'Notifications unavailable',
  'Impossible de vérifier les notifications.': 'Unable to check notifications.',
  'Statistiques indisponibles': 'Statistics unavailable', 'Une erreur est survenue.': 'Something went wrong.',
  'Notifications non activées': 'Notifications not enabled',
  'Langue non enregistrée': 'Language not saved',
  'La langue est enregistrée sur cet appareil, mais le serveur n’a pas pu être mis à jour.': 'The language is saved on this device, but the server could not be updated.',
  'Les notifications push nécessitent l’application mobile.': 'Push notifications require the mobile app.',
  'Autorisez les notifications dans les réglages de votre appareil.': 'Allow notifications in your device settings.',
  'Identifiant du projet Expo introuvable.': 'Expo project ID not found.',
  'Thème non enregistré': 'Theme not saved',
  'Annonces': 'Listings', Favoris: 'Favorites', 'Notifications push': 'Push notifications',
  'Recevoir les notifications push': 'Receive push notifications', 'Activer': 'Enable',
  'Désactiver': 'Disable', 'Messages indisponibles': 'Messages unavailable',
  'Aucune conversation': 'No conversations', 'Chargement...': 'Loading...',
  'Conversation': 'Conversation', 'Aujourd’hui': 'Today', 'Envoyez le premier message': 'Send the first message',
  'Écrire un message': 'Write a message', 'Conversation indisponible': 'Conversation unavailable',
  'Message non envoyé': 'Message not sent', 'Conversation non actualisée': 'Conversation not refreshed',
  'Notifications non mises à jour': 'Notification not updated', 'Action impossible': 'Action failed',
  'Tout lire': 'Mark all as read', 'Réessayer': 'Try again',
  'Vous n’avez aucune notification pour le moment.': 'You have no notifications yet.',
  'Impossible de charger les notifications.': 'Unable to load notifications.',
  'Notifications non lues': 'Unread notifications',
  Lu: 'Read', 'Non lu': 'Unread', 'Aucune notification': 'No notifications',
  'Notification push': 'Push notification', 'Publication impossible': 'Unable to publish',
  'Nouveau message': 'New message', 'Annonce approuvée': 'Listing approved',
  'Annonce rejetée': 'Listing rejected', 'Votre annonce': 'Your listing',
  ' a été approuvée.': ' was approved.', ' a été rejetée.': ' was rejected.',
  ' vous a envoyé un message.': ' sent you a message.',
  'Annonce envoyée': 'Listing submitted',
  'Votre annonce sera visible après validation par un administrateur.': 'Your listing will be visible after an administrator approves it.',
  'Permission refusée': 'Permission denied',
  'Autorisez l’accès aux photos pour ajouter des images.': 'Allow photo access to add images.',
  'Champ manquant': 'Missing information', 'Position manquante': 'Location missing',
  'Touchez la carte pour placer le repère.': 'Tap the map to place the marker.',
  'Veuillez saisir un titre.': 'Please enter a title.',
  'Veuillez saisir la ville ou le quartier.': 'Please enter a city or district.',
  'Veuillez saisir un prix valide supérieur à zéro.': 'Please enter a valid price greater than zero.',
  'La description doit contenir au moins 20 caractères.': 'The description must contain at least 20 characters.',
  'Veuillez saisir une surface valide (au moins 1 m²).': 'Please enter a valid area (at least 1 m²).',
  'Ajoutez au moins une photo.': 'Add at least one photo.',
  'Touchez la carte pour placer le repère': 'Tap the map to place the marker',
  'Quitter ?': 'Leave?', 'Les informations saisies seront perdues.': 'Your entered information will be lost.',
  Rester: 'Stay', Quitter: 'Leave', 'Publier une annonce': 'Post a listing',
  'Type de bien': 'Property type', Transaction: 'Transaction', Informations: 'Details',
  'Photos et position': 'Photos and location', Récapitulatif: 'Summary', Vendre: 'Sell',
  Titre: 'Title', 'Ville / quartier': 'City / district', 'Prix (DT)': 'Price (TND)',
  'Loyer par mois (DT)': 'Monthly rent (TND)', Chambres: 'Bedrooms', 'Salles de bain': 'Bathrooms',
  'Surface m²': 'Area m²', Description: 'Description', 'Ajouter': 'Add',
  Principale: 'Cover photo', 'Position du bien': 'Property location',
  'L’annonce sera vérifiée par un administrateur avant d’être publiée.': 'The listing will be reviewed by an administrator before publication.',
  Retour: 'Back', Publier: 'Publish', Continuer: 'Continue', Photos: 'Photos',
  'Étape': 'Step', 'sur': 'of', 'À vendre': 'For sale',
  'À louer': 'For rent', ' / mois': ' / month', ' photo(s)': ' photo(s)',
  'ch · ': 'bed · ', 'sdb · ': 'bath · ', ' ch · ': ' bedrooms · ',
  ' sdb · ': ' bathrooms · ', ' sdb ·': ' bathrooms ·',
  'Filtres': 'Filters', Réinitialiser: 'Reset', 'Prix': 'Price', 'Prix croissant': 'Price: low to high',
  'Prix décroissant': 'Price: high to low', 'Plus récents': 'Newest',
  'Rayon autour de moi': 'Radius around me', 'Trier par': 'Sort by',
  'Afficher ': 'Show ', ' bien': ' property', ' biens': ' properties',
  'Vous n’avez pas encore d’annonce': 'You have not posted a listing yet',
  'En ligne': 'Published', Refusée: 'Rejected', 'En attente de validation': 'Pending approval',
  'Aucun favori pour le moment': 'No favorites yet', 'Ville, quartier, type...': 'City, district, type...',
  'Aucun résultat pour cette recherche': 'No results for this search',
  'Réinitialiser les filtres': 'Reset filters', 'bien trouvé': 'property found',
  'Bien introuvable': 'Property not found', 'Propriétaire': 'Owner', 'Appeler': 'Call',
  Contacter: 'Contact', 'Contact indisponible': 'Contact unavailable',
  'Le propriétaire de cette annonce est introuvable.': 'The owner of this listing could not be found.',
  'Carte indisponible': 'Map unavailable', 'Impossible de charger les annonces.': 'Unable to load listings.',
  'Rechercher dans cette zone': 'Search this area', 'Aucun bien dans cette zone': 'No properties in this area',
  'Nom complet': 'Full name', Email: 'Email',
  Téléphone: 'Phone', 'Votre nom': 'Your name', Enregistrer: 'Save',
  'Nom obligatoire': 'Name required', 'Veuillez saisir votre nom.': 'Please enter your name.',
  'Email invalide': 'Invalid email', 'Veuillez saisir un email valide.': 'Please enter a valid email address.',
  'Connexion client': 'Customer login', 'Mot de passe': 'Password',
  'Mot de passe oublié ?': 'Forgot password?', 'Se connecter': 'Log in', 'Connexion...': 'Signing in...',
  'Champs manquants': 'Missing information', 'Saisissez votre email et votre mot de passe.': 'Enter your email and password.',
  'Connexion impossible': 'Unable to log in',
  'ou': 'or', 'Pas encore de compte ? ': 'No account yet? ',
  'Administrateur ? ': 'Administrator? ', 'Espace admin': 'Admin area',
  'Achetez, louez et publiez vos biens immobiliers en toute simplicité.': 'Buy, rent, and list properties with ease.',
  'Rejoignez DarImmo pour acheter, louer et publier vos biens.': 'Join DarImmo to buy, rent, and list properties.',
  'Confirmer le mot de passe': 'Confirm password', '8 caractères minimum': 'At least 8 characters',
  'Répétez le mot de passe': 'Re-enter your password', 'Créer mon compte': 'Create my account',
  'Création...': 'Creating...', 'Déjà un compte ? ': 'Already have an account? ',
  'Inscription impossible': 'Unable to sign up', 'Mot de passe trop court': 'Password too short',
  'Minimum 8 caractères.': 'At least 8 characters.', 'Mots de passe différents': 'Passwords do not match',
  'Les deux mots de passe doivent être identiques.': 'The passwords must match.',
  'Mot de passe oublié': 'Forgot password',
  'Saisissez l’email de votre compte. Nous vous enverrons un code pour choisir un nouveau mot de passe.': 'Enter your account email. We will send you a code to choose a new password.',
  'Code à 6 chiffres': '6-digit code', 'Nouveau mot de passe': 'New password',
  'Au moins 6 caractères': 'At least 6 characters',
  'Veuillez patienter...': 'Please wait...', 'Changer le mot de passe': 'Change password',
  'Envoyer le code': 'Send code', 'Code envoyé': 'Code sent',
  'Si un compte existe, un code arrive par email.': 'If an account exists, a code will be sent by email.',
  'Code invalide': 'Invalid code', 'Entrez le code à 6 chiffres.': 'Enter the 6-digit code.',
  'Mot de passe invalide': 'Invalid password', 'Il doit contenir au moins 6 caractères.': 'It must contain at least 6 characters.',
  'Les mots de passe ne correspondent pas.': 'The passwords do not match.',
  'Mot de passe modifié': 'Password changed', 'Vous pouvez maintenant vous connecter.': 'You can now log in.',
  'Espace administrateur': 'Administrator area',
  'Accès réservé à l’équipe DarImmo : modération des annonces et gestion des utilisateurs.': 'DarImmo team only: listing moderation and user management.',
  'Email professionnel': 'Work email', 'Accéder au tableau de bord': 'Open dashboard',
  'Vous êtes un client ? ': 'Are you a customer? ',
  Tableau: 'Dashboard', Utilisateurs: 'Users', 'Annonces actives': 'Active listings',
  'À valider': 'Pending review', Refusées: 'Rejected', 'Annonces à valider': 'Listings to review',
  'Aucune annonce en attente': 'No listings awaiting review', 'Toutes': 'All',
  'Actives': 'Active', 'Rechercher une annonce ou un vendeur': 'Search listings or sellers',
  'Aucune annonce pour ces critères': 'No listings match these filters',
  'Rechercher par nom ou email': 'Search by name or email',
  'Aucun utilisateur trouvé': 'No users found', 'Voir le profil': 'View profile',
  'Approuver': 'Approve', 'Refuser': 'Reject', 'En attente': 'Pending',
  'Une erreur est survenue. Réessayez.': 'Something went wrong. Please try again.',
  'Refuser l’annonce ?': 'Reject this listing?', 'Le vendeur sera informé du refus.': 'The seller will be notified.',
  Annuler: 'Cancel', 'Profil indisponible': 'Profile unavailable',
  'Non disponible': 'Unavailable', 'Non renseigné': 'Not provided',
  Rôle: 'Role', Inscription: 'Registration', État: 'Status', Bloqué: 'Blocked',
  'Bloquer cet utilisateur ?': 'Block this user?', 'Débloquer cet utilisateur ?': 'Unblock this user?',
  'ne pourra plus se connecter.': ' will no longer be able to log in.',
  ' pourra de nouveau se connecter.': ' will be able to log in again.',
  Bloquer: 'Block', Débloquer: 'Unblock', 'Déconnexion impossible': 'Unable to log out',
  'Remplissez les trois champs du formulaire.': 'Fill in all three fields.',
  'Le nouveau mot de passe doit contenir au moins 6 caractères.': 'The new password must be at least 6 characters.',
  'Mot de passe inchangé': 'Password unchanged',
  'Choisissez un mot de passe différent de l’actuel.': 'Choose a password different from the current one.',
  'Confirmation incorrecte': 'Confirmation does not match',
  'Les deux nouveaux mots de passe ne correspondent pas.': 'The new passwords do not match.',
  'Votre mot de passe a été mis à jour.': 'Your password has been updated.',
  'Modification impossible': 'Unable to update',
  'Saisissez votre mot de passe actuel, puis choisissez-en un nouveau.': 'Enter your current password, then choose a new one.',
  'Mot de passe actuel': 'Current password', 'Confirmer le nouveau mot de passe': 'Confirm new password',
  'Répétez le nouveau mot de passe': 'Re-enter the new password',
  'Par ': 'By ', 'annonce(s)': 'listing(s)', 'utilisateur(s)': 'user(s)',
  'Étape 1 sur 4 · Type de bien': 'Step 1 of 4 · Property type',
  'Étape 2 sur 4 · Informations': 'Step 2 of 4 · Details',
  'Étape 3 sur 4 · Photos et position': 'Step 3 of 4 · Photos and location',
  'Étape 4 sur 4 · Récapitulatif': 'Step 4 of 4 · Summary',
  'Votre prochain chez-vous commence ici': 'Your next home starts here',
  'Chargement…': 'Loading…', 'Ex : Villa avec jardin': 'E.g. villa with a garden',
  'Ex : La Marsa': 'E.g. La Marsa', 'Décrivez le bien (20 caractères minimum)…': 'Describe the property (at least 20 characters)…',
  ' sur ': ' of ', appartement: 'Apartment',
  villa: 'Villa', terrain: 'Land', local: 'Commercial space', bureau: 'Office',
  ' trouvé': ' found', 'Sur': 'On', 'Sélectionnez une langue': 'Choose a language',
  'Annonces rejetées': 'Rejected listings', 'Téléphone : ': 'Phone: ',
  'Email : ': 'Email: ', 'Rôle : ': 'Role: ', 'Inscription : ': 'Joined: ',
  'Annonces : ': 'Listings: ', 'Favoris : ': 'Favorites: ', 'État : ': 'Status: ',
  admin: 'Administrator', agent: 'Agent', user: 'User', 'Langue invalide': 'Invalid language',
  'Accès refusé': 'Access denied',
};

const ar: Record<string, string> = {
  'Pas de connexion internet': 'لا يوجد اتصال بالإنترنت',
  Accueil: 'الرئيسية', Carte: 'الخريطة', Messages: 'الرسائل', Profil: 'الملف الشخصي',
  'Tunis, Tunisie': 'تونس، تونس', 'Trouvez votre chez-vous': 'اعثر على منزلك الجديد',
  'Ville, quartier, adresse': 'المدينة، الحي، العنوان', Acheter: 'شراء', Louer: 'إيجار',
  'Rechercher une annonce par ville ou quartier': 'ابحث عن إعلان حسب المدينة أو الحي',
  'Effacer la recherche': 'مسح البحث',
  Rechercher: 'بحث',
  Appartement: 'شقة', Villa: 'فيلا', Terrain: 'أرض', Local: 'محل تجاري',
  'Près de vous': 'بالقرب منك', 'Voir tout': 'عرض الكل', 'Aucun bien pour le moment': 'لا توجد عقارات حاليًا',
  'Récemment ajoutés': 'أُضيفت مؤخرًا', 'Mes annonces': 'إعلاناتي', 'Mes favoris': 'المفضلة', Favoris: 'المفضلة',
  'Mes messages': 'رسائلي', Notifications: 'الإشعارات', Langue: 'اللغة',
  Français: 'الفرنسية', 'Mode sombre': 'الوضع الداكن', 'Modifier le profil': 'تعديل الملف الشخصي',
  'Se déconnecter': 'تسجيل الخروج', 'Notifications indisponibles': 'الإشعارات غير متاحة',
  'Impossible de vérifier les notifications.': 'تعذّر التحقق من الإشعارات.',
  'Statistiques indisponibles': 'الإحصائيات غير متاحة', 'Une erreur est survenue.': 'حدث خطأ ما.',
  'Notifications non activées': 'الإشعارات غير مفعّلة',
  'Langue non enregistrée': 'لم يتم حفظ اللغة',
  'La langue est enregistrée sur cet appareil, mais le serveur n’a pas pu être mis à jour.': 'تم حفظ اللغة على هذا الجهاز، ولكن تعذّر تحديث الخادم.',
  'Les notifications push nécessitent l’application mobile.': 'إشعارات الدفع متاحة عبر تطبيق الهاتف فقط.',
  'Autorisez les notifications dans les réglages de votre appareil.': 'اسمح بالإشعارات من إعدادات جهازك.',
  'Identifiant du projet Expo introuvable.': 'لم يتم العثور على معرّف مشروع Expo.',
  'Thème non enregistré': 'لم يتم حفظ السمة', 'Annonces': 'الإعلانات',
  'Notifications push': 'إشعارات الدفع', 'Recevoir les notifications push': 'تلقي إشعارات الدفع',
  'Activer': 'تفعيل', 'Désactiver': 'إيقاف', 'Messages indisponibles': 'الرسائل غير متاحة',
  'Aucune conversation': 'لا توجد محادثات', 'Chargement...': 'جارٍ التحميل...',
  Conversation: 'محادثة', 'Aujourd’hui': 'اليوم', 'Envoyez le premier message': 'أرسل الرسالة الأولى',
  'Écrire un message': 'اكتب رسالة', 'Conversation indisponible': 'المحادثة غير متاحة',
  'Message non envoyé': 'لم تُرسل الرسالة', 'Conversation non actualisée': 'لم يتم تحديث المحادثة',
  'Notification non mise à jour': 'لم يتم تحديث الإشعار', 'Action impossible': 'تعذّر تنفيذ الإجراء',
  'Tout lire': 'تحديد الكل كمقروء', 'Réessayer': 'إعادة المحاولة',
  'Vous n’avez aucune notification pour le moment.': 'لا توجد إشعارات حاليًا.',
  'Impossible de charger les notifications.': 'تعذّر تحميل الإشعارات.',
  'Notifications non lues': 'الإشعارات غير المقروءة',
  Lu: 'مقروء', 'Non lu': 'غير مقروء', 'Aucune notification': 'لا توجد إشعارات',
  'Notification push': 'إشعار دفع', 'Publication impossible': 'تعذّر النشر',
  'Nouveau message': 'رسالة جديدة', 'Annonce approuvée': 'تمت الموافقة على الإعلان',
  'Annonce rejetée': 'تم رفض الإعلان', 'Votre annonce': 'إعلانك',
  ' a été approuvée.': ' تمت الموافقة عليه.', ' a été rejetée.': ' تم رفضه.',
  ' vous a envoyé un message.': ' أرسل إليك رسالة.',
  'Annonce envoyée': 'تم إرسال الإعلان',
  'Votre annonce sera visible après validation par un administrateur.': 'سيظهر إعلانك بعد موافقة المسؤول.',
  'Permission refusée': 'تم رفض الإذن',
  'Autorisez l’accès aux photos pour ajouter des images.': 'اسمح بالوصول إلى الصور لإضافة صور.',
  'Champ manquant': 'معلومات ناقصة', 'Position manquante': 'الموقع مفقود',
  'Touchez la carte pour placer le repère.': 'المس الخريطة لوضع العلامة.',
  'Veuillez saisir un titre.': 'يرجى إدخال عنوان.',
  'Veuillez saisir la ville ou le quartier.': 'يرجى إدخال المدينة أو الحي.',
  'Veuillez saisir un prix valide supérieur à zéro.': 'يرجى إدخال سعر صحيح أكبر من صفر.',
  'La description doit contenir au moins 20 caractères.': 'يجب ألا يقل الوصف عن 20 حرفًا.',
  'Veuillez saisir une surface valide (au moins 1 m²).': 'يرجى إدخال مساحة صحيحة (متر مربع واحد على الأقل).',
  'Ajoutez au moins une photo.': 'أضف صورة واحدة على الأقل.',
  'Touchez la carte pour placer le repère': 'المس الخريطة لوضع العلامة',
  'Quitter ?': 'مغادرة؟', 'Les informations saisies seront perdues.': 'ستُفقد المعلومات التي أدخلتها.',
  Rester: 'البقاء', Quitter: 'مغادرة', 'Publier une annonce': 'نشر إعلان',
  'Type de bien': 'نوع العقار', Transaction: 'المعاملة', Informations: 'التفاصيل',
  'Photos et position': 'الصور والموقع', Récapitulatif: 'الملخص', Vendre: 'بيع',
  Titre: 'العنوان', 'Ville / quartier': 'المدينة / الحي', 'Prix (DT)': 'السعر (د.ت)',
  'Loyer par mois (DT)': 'الإيجار الشهري (د.ت)', Chambres: 'غرف النوم', 'Salles de bain': 'الحمّامات',
  'Surface m²': 'المساحة م²', Description: 'الوصف', Ajouter: 'إضافة',
  Principale: 'الصورة الرئيسية', 'Position du bien': 'موقع العقار',
  'L’annonce sera vérifiée par un administrateur avant d’être publiée.': 'سيراجع المسؤول الإعلان قبل نشره.',
  Retour: 'رجوع', Publier: 'نشر', Continuer: 'متابعة', Photos: 'الصور',
  ' / mois': ' / شهريًا', ' photo(s)': ' صورة', 'ch · ': ' غرف · ', 'sdb · ': ' حمّام · ',
  Filtres: 'عوامل التصفية', Réinitialiser: 'إعادة ضبط',
  'Prix croissant': 'السعر: من الأقل إلى الأعلى', 'Prix décroissant': 'السعر: من الأعلى إلى الأقل',
  'Plus récents': 'الأحدث', 'Rayon autour de moi': 'النطاق حولي', 'Trier par': 'ترتيب حسب',
  'Vous n’avez pas encore d’annonce': 'لم تنشر أي إعلان بعد',
  'En ligne': 'منشور', Refusée: 'مرفوض', 'En attente de validation': 'بانتظار الموافقة',
  'Aucun favori pour le moment': 'لا توجد عقارات مفضلة بعد',
  'Ville, quartier, type...': 'المدينة، الحي، النوع...', 'Aucun résultat pour cette recherche': 'لا توجد نتائج لهذا البحث',
  'Réinitialiser les filtres': 'إعادة ضبط عوامل التصفية', 'Bien introuvable': 'العقار غير موجود',
  Propriétaire: 'المالك', Appeler: 'اتصال', Contacter: 'تواصل',
  'Contact indisponible': 'جهة الاتصال غير متاحة',
  'Le propriétaire de cette annonce est introuvable.': 'لم يتم العثور على مالك هذا الإعلان.',
  'Carte indisponible': 'الخريطة غير متاحة', 'Impossible de charger les annonces.': 'تعذّر تحميل الإعلانات.',
  'Rechercher dans cette zone': 'البحث في هذه المنطقة', 'Aucun bien dans cette zone': 'لا توجد عقارات في هذه المنطقة',
  'Nom complet': 'الاسم الكامل', Email: 'البريد الإلكتروني', Téléphone: 'الهاتف',
  'Votre nom': 'اسمك', Enregistrer: 'حفظ', 'Nom obligatoire': 'الاسم مطلوب',
  'Veuillez saisir votre nom.': 'يرجى إدخال اسمك.', 'Email invalide': 'البريد الإلكتروني غير صالح',
  'Veuillez saisir un email valide.': 'يرجى إدخال بريد إلكتروني صالح.',
  'Connexion client': 'تسجيل دخول العميل', 'Mot de passe': 'كلمة المرور',
  'Mot de passe oublié ?': 'هل نسيت كلمة المرور؟', 'Se connecter': 'تسجيل الدخول',
  'Connexion...': 'جارٍ تسجيل الدخول...', 'Champs manquants': 'معلومات ناقصة',
  'Saisissez votre email et votre mot de passe.': 'أدخل بريدك الإلكتروني وكلمة المرور.',
  'Connexion impossible': 'تعذّر تسجيل الدخول',
  ou: 'أو', 'Pas encore de compte ? ': 'ليس لديك حساب؟ ', 'Créer un compte': 'إنشاء حساب',
  'Administrateur ? ': 'هل أنت مسؤول؟ ', 'Espace admin': 'مساحة المسؤول',
  'Achetez, louez et publiez vos biens immobiliers en toute simplicité.': 'اشترِ أو استأجر أو انشر عقارك بسهولة.',
  'Rejoignez DarImmo pour acheter, louer et publier vos biens.': 'انضم إلى DarImmo لشراء العقارات أو استئجارها أو نشرها.',
  'Confirmer le mot de passe': 'تأكيد كلمة المرور', '8 caractères minimum': '8 أحرف على الأقل',
  'Répétez le mot de passe': 'أعد إدخال كلمة المرور', 'Créer mon compte': 'إنشاء حسابي',
  'Création...': 'جارٍ الإنشاء...', 'Déjà un compte ? ': 'لديك حساب بالفعل؟ ',
  'Inscription impossible': 'تعذّر إنشاء الحساب', 'Mot de passe trop court': 'كلمة المرور قصيرة جدًا',
  'Minimum 8 caractères.': '8 أحرف على الأقل.', 'Mots de passe différents': 'كلمتا المرور غير متطابقتين',
  'Les deux mots de passe doivent être identiques.': 'يجب أن تتطابق كلمتا المرور.',
  'Mot de passe oublié': 'نسيت كلمة المرور',
  'Saisissez l’email de votre compte. Nous vous enverrons un code pour choisir un nouveau mot de passe.': 'أدخل بريد حسابك. سنرسل إليك رمزًا لاختيار كلمة مرور جديدة.',
  'Code à 6 chiffres': 'رمز من 6 أرقام', 'Nouveau mot de passe': 'كلمة مرور جديدة',
  'Au moins 6 caractères': '6 أحرف على الأقل', 'Veuillez patienter...': 'يرجى الانتظار...',
  'Changer le mot de passe': 'تغيير كلمة المرور', 'Envoyer le code': 'إرسال الرمز',
  'Code envoyé': 'تم إرسال الرمز', 'Si un compte existe, un code arrive par email.': 'إذا كان الحساب موجودًا، فسيصل رمز إلى بريدك.',
  'Code invalide': 'الرمز غير صالح', 'Entrez le code à 6 chiffres.': 'أدخل الرمز المكوّن من 6 أرقام.',
  'Mot de passe invalide': 'كلمة المرور غير صالحة',
  'Il doit contenir au moins 6 caractères.': 'يجب أن تتكون من 6 أحرف على الأقل.',
  'Les mots de passe ne correspondent pas.': 'كلمتا المرور غير متطابقتين.',
  'Mot de passe modifié': 'تم تغيير كلمة المرور', 'Vous pouvez maintenant vous connecter.': 'يمكنك تسجيل الدخول الآن.',
  'Espace administrateur': 'مساحة المسؤول',
  'Accès réservé à l’équipe DarImmo : modération des annonces et gestion des utilisateurs.': 'خاص بفريق DarImmo: مراجعة الإعلانات وإدارة المستخدمين.',
  'Email professionnel': 'البريد الإلكتروني للعمل', 'Accéder au tableau de bord': 'فتح لوحة التحكم',
  'Vous êtes un client ? ': 'هل أنت عميل؟ ', Tableau: 'لوحة التحكم', Utilisateurs: 'المستخدمون',
  'Annonces actives': 'الإعلانات النشطة', 'À valider': 'بانتظار المراجعة', Refusées: 'مرفوضة',
  'Annonces à valider': 'إعلانات بانتظار المراجعة', 'Aucune annonce en attente': 'لا توجد إعلانات بانتظار المراجعة',
  Toutes: 'الكل', Actives: 'نشطة', 'Rechercher une annonce ou un vendeur': 'ابحث عن إعلان أو بائع',
  'Aucune annonce pour ces critères': 'لا توجد إعلانات مطابقة لهذه المعايير',
  'Rechercher par nom ou email': 'البحث بالاسم أو البريد الإلكتروني',
  'Aucun utilisateur trouvé': 'لم يتم العثور على مستخدمين', 'Voir le profil': 'عرض الملف الشخصي',
  Approuver: 'موافقة', Refuser: 'رفض', 'En attente': 'قيد الانتظار',
  'Une erreur est survenue. Réessayez.': 'حدث خطأ. حاول مرة أخرى.',
  'Refuser l’annonce ?': 'هل تريد رفض الإعلان؟', 'Le vendeur sera informé du refus.': 'سيتم إبلاغ البائع بالرفض.',
  Annuler: 'إلغاء', 'Profil indisponible': 'الملف الشخصي غير متاح',
  'Non disponible': 'غير متاح', 'Non renseigné': 'غير محدد', Rôle: 'الدور',
  Inscription: 'تاريخ التسجيل', État: 'الحالة', Bloqué: 'محظور',
  'Bloquer cet utilisateur ?': 'هل تريد حظر هذا المستخدم؟', 'Débloquer cet utilisateur ?': 'هل تريد إلغاء حظر هذا المستخدم؟',
  'ne pourra plus se connecter.': ' لن يتمكن من تسجيل الدخول بعد الآن.',
  ' pourra de nouveau se connecter.': ' سيتمكن من تسجيل الدخول مجددًا.',
  Bloquer: 'حظر', Débloquer: 'إلغاء الحظر', 'Déconnexion impossible': 'تعذّر تسجيل الخروج',
  'Remplissez les trois champs du formulaire.': 'املأ الحقول الثلاثة.',
  'Le nouveau mot de passe doit contenir au moins 6 caractères.': 'يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف.',
  'Mot de passe inchangé': 'لم تتغير كلمة المرور',
  'Choisissez un mot de passe différent de l’actuel.': 'اختر كلمة مرور مختلفة عن الحالية.',
  'Confirmation incorrecte': 'التأكيد غير صحيح',
  'Les deux nouveaux mots de passe ne correspondent pas.': 'كلمتا المرور الجديدتان غير متطابقتين.',
  'Votre mot de passe a été mis à jour.': 'تم تحديث كلمة المرور.',
  'Modification impossible': 'تعذّر التحديث',
  'Saisissez votre mot de passe actuel, puis choisissez-en un nouveau.': 'أدخل كلمة المرور الحالية ثم اختر كلمة مرور جديدة.',
  'Mot de passe actuel': 'كلمة المرور الحالية', 'Confirmer le nouveau mot de passe': 'تأكيد كلمة المرور الجديدة',
  'Répétez le nouveau mot de passe': 'أعد إدخال كلمة المرور الجديدة', 'Par ': 'بواسطة ',
  'Étape 1 sur 4 · Type de bien': 'الخطوة 1 من 4 · نوع العقار',
  'Étape 2 sur 4 · Informations': 'الخطوة 2 من 4 · التفاصيل',
  'Étape 3 sur 4 · Photos et position': 'الخطوة 3 من 4 · الصور والموقع',
  'Étape 4 sur 4 · Récapitulatif': 'الخطوة 4 من 4 · الملخص',
  'Votre prochain chez-vous commence ici': 'يبدأ منزلك القادم من هنا',
  'Chargement…': 'جارٍ التحميل…', 'Ex : Villa avec jardin': 'مثال: فيلا بحديقة',
  'Ex : La Marsa': 'مثال: المرسى', 'Décrivez le bien (20 caractères minimum)…': 'صف العقار (20 حرفًا على الأقل)…',
  ' sur ': ' من ', appartement: 'شقة', villa: 'فيلا', terrain: 'أرض', local: 'محل تجاري', bureau: 'مكتب',
  ' bien': ' عقار', ' biens': ' عقارات', ' trouvé': ' موجود',
  'Afficher ': 'عرض ', 'Sur': 'على', 'Sélectionnez une langue': 'اختر لغة',
  'Annonces rejetées': 'الإعلانات المرفوضة', 'Téléphone : ': 'الهاتف: ',
  'Email : ': 'البريد الإلكتروني: ', 'Rôle : ': 'الدور: ', 'Inscription : ': 'تاريخ التسجيل: ',
  'Annonces : ': 'الإعلانات: ', 'Favoris : ': 'المفضلة: ', 'État : ': 'الحالة: ',
  admin: 'مسؤول', agent: 'وكيل', user: 'مستخدم', 'Langue invalide': 'اللغة غير صالحة',
  'Accès refusé': 'تم رفض الوصول',
};

type LanguageContextValue = {
  language: Language;
  ready: boolean;
  isRTL: boolean;
  setLanguage: (language: Language) => Promise<void>;
  t: (text: string) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLanguage(): Promise<Language> {
  const read = Platform.OS === 'web'
    ? Promise.resolve(globalThis.localStorage.getItem(storageKey))
    : SecureStore.getItemAsync(storageKey);
  return read.then((value) => value === 'en' || value === 'ar' ? value : 'fr');
}

function saveLanguage(language: Language): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage.setItem(storageKey, language);
    return Promise.resolve();
  }
  return SecureStore.setItemAsync(storageKey, language);
}

export function translateText(text: string, language: Language): string {
  if (language === 'fr') return text;
  const dictionary = language === 'ar' ? ar : en;
  const leading = text.match(/^\s*/)?.[0] ?? '';
  const trailing = text.match(/\s*$/)?.[0] ?? '';
  const key = text.trim();
  const exact = dictionary[key];
  if (exact !== undefined) return `${leading}${exact}${trailing}`;

  let translated = text;
  for (const [source, target] of Object.entries(dictionary).sort(([a], [b]) => b.length - a.length)) {
    translated = translated.replaceAll(source, target);
  }
  return translated;
}

export function formatListingPrice(price: number, mode: 'acheter' | 'louer', language: Language): string {
  const locale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : 'ar-TN';
  const amount = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(price);
  const currency = language === 'ar' ? 'د.ت' : language === 'en' ? 'TND' : 'DT';
  const monthly = mode === 'louer'
    ? language === 'ar' ? ' / شهريًا' : language === 'en' ? ' / month' : ' / mois'
    : '';
  return `${amount} ${currency}${monthly}`;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('fr');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    readStoredLanguage()
      .then((saved) => {
        if (active) {
          I18nManager.allowRTL(true);
          I18nManager.forceRTL(saved === 'ar');
          activeLanguage = saved;
          setLanguageState(saved);
        }
      })
      .catch((error) => console.error('Unable to load saved language preference.', error))
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback(async (next: Language) => {
    await saveLanguage(next);
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(next === 'ar');
    activeLanguage = next;
    setLanguageState(next);
    if (await hasSession()) {
      try {
        await updateUserLanguage(next);
      } catch (error) {
        console.error('Unable to synchronize the saved language with the server.', error);
        throw new Error('La langue est enregistrée sur cet appareil, mais le serveur n’a pas pu être mis à jour.');
      }
    }
  }, []);
  const t = useCallback((text: string) => translateText(text, language), [language]);
  const value = useMemo(
    () => ({ language, ready, isRTL: language === 'ar', setLanguage, t }),
    [language, ready, setLanguage, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLanguage must be used within LanguageProvider');
  return value;
}

export function I18nText({ children, ...props }: TextProps) {
  const { t } = useLanguage();
  const localized = typeof children === 'string'
    ? t(children)
    : Array.isArray(children)
      ? children.map((child) => typeof child === 'string' ? t(child) : child)
      : children;
  return <NativeText {...props}>{localized}</NativeText>;
}

export function I18nTextInput({ placeholder, ...props }: TextInputProps) {
  const { t } = useLanguage();
  return <NativeTextInput {...props} placeholder={placeholder ? t(placeholder) : placeholder} />;
}

type AlertButtons = Parameters<typeof NativeAlert.alert>[2];

export const I18nAlert = {
  alert(title: string, message?: string, buttons?: AlertButtons, options?: Parameters<typeof NativeAlert.alert>[3]) {
    const localizedButtons = buttons?.map((button) => ({
      ...button,
      text: button.text ? translateText(button.text, activeLanguage) : button.text,
    }));
    NativeAlert.alert(
      translateText(title, activeLanguage),
      message ? translateText(message, activeLanguage) : message,
      localizedButtons,
      options,
    );
  },
};
