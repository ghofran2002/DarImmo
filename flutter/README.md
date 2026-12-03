# DarImmo - Flutter `lib` folder

How to use it:

1. Create the project (in the folder where you want it):
   flutter create darimmo_flutter --org com.darimmo --platforms web,android
   cd darimmo_flutter

2. Install the packages. Do NOT install supabase_flutter:
   flutter pub get

3. Run the existing Flutter tests:
   flutter test

4. Delete the `lib` folder of the new project and copy the `lib` folder of this zip in its place.

5. Start the backend (in the backend folder): npm start
   Then run the app:
   flutter run -d chrome
   Log in with an account created by the Register screen.

API address (lib/core/api_client.dart):
  - Chrome:            http://localhost:5000/api
  - Android emulator:  http://10.0.2.2:5000/api
  For a real phone or Google Play, the backend must be hosted online (HTTPS) and this address changed.

Screens included: Splash, Login (client), Register, Admin login,
Home, Results + filters, Detail, Favorites, Profile, Publish (4 steps, map, photos),
Map search, Messages, and API-backed Notifications.

The map uses OpenStreetMap tiles and the public Nominatim geocoder for place
search. Searches are rate-limited; network access is required. Current-location
access requests foreground location permission on Android and iOS.

Notifications and unread-message counts use the existing authenticated API.
Flutter does not currently register a device push token, so in-app notification
refresh works but push delivery to Flutter is not configured.
