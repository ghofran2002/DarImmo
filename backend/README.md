# DarImmo Backend

REST API for the DarImmo mobile clients.

## Setup

```powershell
cd backend
Copy-Item .env.example .env
npm install
npm start
```

The default base URL is `http://localhost:5000`. The server requires
`MONGODB_URI`, `JWT_SECRET`, and `JWT_EXPIRES_IN`. Cloudinary variables are
required for image uploads. Notifications are stored in MongoDB and sent to
registered Expo push tokens through the Expo Push API.
Set `HOST=0.0.0.0` when testing from a physical device or another computer.
Never put MongoDB, JWT, or Cloudinary secrets in a mobile app.

Password reset email requires `EMAIL_USER` and `EMAIL_PASS` in the backend
`.env`. For Gmail, use an app password. `SMTP_USER` and `SMTP_PASS` remain
supported for existing deployments; the mail host defaults to Gmail unless
`SMTP_HOST` is set. Never put email credentials in Flutter.

## Authentication

Register and login return a JWT in `data.token`. Send it on private routes:

```http
Authorization: Bearer <token>
```

All responses use `{ "success": boolean, "message": string, "data": {} }`;
validation and error responses additionally include `errors`.

## Endpoints

| Method | Path | Auth | Purpose |
|---|---|---:|---|
| GET | `/` | No | API welcome response |
| GET | `/api/health` | No | Server and database status |
| POST | `/api/auth/register` | No | Create a user (`name`, `email`, `password`, optional `phone`, `role`) |
| POST | `/api/auth/login` | No | Login (`email`, `password`) |
| POST | `/api/auth/forgot-password` | No | Send a 6-digit, 5-minute password-reset code without revealing account existence |
| POST | `/api/auth/verify-reset-code` | No | Verify the code and issue a short-lived reset token |
| POST | `/api/auth/reset-password` | No | Change password using `{ "email", "resetToken", "newPassword" }`; reset tokens are single-use |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/users/profile` | Yes | Current profile |
| PUT | `/api/users/profile` | Yes | Update `name`, `phone`, `avatar`, or preferred `language` (`fr`, `en`, `ar`) |
| PUT | `/api/users/password` | Yes | Change password; returns a refreshed JWT and invalidates earlier sessions |
| GET | `/api/properties` | No | Approved properties; supports `search`, `city`, `type`, `transactionType`, `minPrice`, `maxPrice`, `sort`, `page`, and `limit` |
| GET | `/api/properties/mine` | Yes | Current user's properties, including pending and rejected listings |
| GET | `/api/properties/nearby` | No | Nearby approved properties using `lng`, `lat`, and optional `distance` in metres |
| GET | `/api/properties/:id` | No | Property details |
| POST | `/api/properties` | Yes | Create a property; it starts as `pending` |
| PUT | `/api/properties/:id` | Yes | Update the owner's property |
| DELETE | `/api/properties/:id` | Yes | Delete the owner's property |
| POST | `/api/properties/:id/images` | Yes | Upload up to five total images, `multipart/form-data` field `images` |
| DELETE | `/api/properties/:id/images/:publicId` | Yes | Delete one owned property image |
| GET | `/api/favorites` | Yes | List current user's favorites |
| POST | `/api/favorites/:propertyId` | Yes | Add a favorite |
| DELETE | `/api/favorites/:propertyId` | Yes | Remove a favorite |
| GET | `/api/messages` | Yes | List conversations |
| GET | `/api/messages/unread-count` | Yes | Return the exact unread message count |
| POST | `/api/messages` | Yes | Send `{ "receiver": "<userId>", "content": "...", "property": "<optionalPropertyId>" }` |
| GET | `/api/messages/:userId` | Yes | Conversation history |
| GET | `/api/notifications` | Yes | All notifications and unread count |
| PUT | `/api/notifications/:id/read` | Yes | Mark one notification as read |
| PUT | `/api/notifications/read-all` | Yes | Mark all notifications as read |
| POST | `/api/notifications/device-token` | Yes | Register an Expo push token |
| GET | `/api/admin/dashboard` | Yes (admin) | Read user and property counts plus the five latest pending properties |
| GET | `/api/admin/properties` | Yes (admin) | List properties; optional `status` is `pending`, `approved`, or `rejected` |
| GET | `/api/admin/users` | Yes (admin) | List users without credential or device-token data |
| GET | `/api/admin/users/:id` | Yes (admin) | Read a user's profile and basic counts |
| PUT | `/api/admin/users/:id/block` | Yes (admin) | Set `{ "blocked": true/false }`; blocked users cannot log in or use protected routes |
| DELETE | `/api/admin/users/:id` | Yes (admin) | Delete a non-admin user and their properties, favorites, messages, and notifications; admins cannot delete admin accounts |

## Limits and roles

- Message content is trimmed and limited to 1,000 characters.
- Property image uploads accept JPEG, PNG, and WebP files up to 5 MB each,
  with a maximum of five images per property.
- Registration accepts `user` and `agent`; `admin` is not assignable through
  public registration.
- Invalid message IDs, filters, coordinates, and pagination parameters return
  HTTP 400; unknown resources return HTTP 404.
- MongoDB and Cloudinary credentials must be supplied through environment
  variables; never commit `.env`.
