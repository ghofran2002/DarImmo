import Constants from 'expo-constants';
import { File } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { Filters } from './filters';
import { Listing, normalizeListingImages } from './data';
import { initials, Profile } from './profile';
import type { ImagePickerAsset } from 'expo-image-picker';

const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
const developmentHost = Constants.expoConfig?.hostUri
  ? new URL(`http://${Constants.expoConfig.hostUri}`).hostname
  : undefined;
const defaultUrl = Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';
const inferredUrl = developmentHost ? `http://${developmentHost}:5000` : defaultUrl;
export const API_BASE_URL = (configuredUrl || inferredUrl).replace(/\/+$/, '') + '/api';
const tokenKey = 'darimmo.jwt';
const requestTimeoutMs = 15000;

async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') return globalThis.sessionStorage.getItem(tokenKey);
  return SecureStore.getItemAsync(tokenKey);
}

async function setToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.sessionStorage.setItem(tokenKey, token);
    return;
  }
  await SecureStore.setItemAsync(tokenKey, token);
}

async function removeToken(): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.sessionStorage.removeItem(tokenKey);
    return;
  }
  await SecureStore.deleteItemAsync(tokenKey);
}

export type AuthResult = { role: 'client' | 'admin'; user: Profile & { id: string; role: string } };
export type OwnedListing = Listing & { status: 'pending' | 'approved' | 'rejected' };
export type ConversationPreview = {
  userId: string;
  name: string;
  initials: string;
  lastMessage: string;
};
export type ChatMessage = { id: string; from: 'me' | 'them'; text: string };
export type AdminListingStatus = 'pending' | 'approved' | 'rejected';
export type AdminListing = Listing & {
  description: string;
  address: string;
  createdAt: string | null;
  status: AdminListingStatus;
  ownerName: string;
};
export type AdminUser = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  avatar: string | null;
  isBlocked: boolean;
  createdAt: string | null;
};
export type AdminUserDetails = AdminUser & {
  propertyCount: number;
  favoriteCount: number;
};
export type AdminDashboard = {
  userCount: number;
  activeCount: number;
  pendingCount: number;
  rejectedCount: number;
  pendingProperties: AdminListing[];
};
export type AppNotification = {
  id: string;
  type: string;
  title: string;
  message: string;
  data: Record<string, string>;
  read: boolean;
  createdAt: string;
};
export type NotificationFeed = {
  notifications: AppNotification[];
  unreadCount: number;
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), requestTimeoutMs);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const validationDetails = Array.isArray(payload.errors)
        ? payload.errors
            .map((item: any) => {
              if (typeof item?.message !== 'string') return '';
              return typeof item.field === 'string' ? `${item.field}: ${item.message}` : item.message;
            })
            .filter(Boolean)
            .join('\n')
        : '';
      throw new Error(
        validationDetails
          ? `${payload.message || `Erreur HTTP ${response.status}`}\n${validationDetails}`
          : payload.message || `Erreur HTTP ${response.status}`,
      );
    }
    return payload as T;
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error('Le serveur ne répond pas. Vérifiez son adresse réseau et réessayez.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

function mapListing(raw: any): Listing {
  const latitude = mapCoordinate(raw.location?.coordinates?.[1] ?? raw.latitude ?? raw.lat, -90, 90);
  const longitude = mapCoordinate(raw.location?.coordinates?.[0] ?? raw.longitude ?? raw.lng, -180, 180);
  return {
    id: String(raw.id ?? raw._id),
    price: String(raw.priceLabel ?? `${raw.price ?? 0} DT`),
    priceNum: Number(raw.price ?? 0),
    title: String(raw.title ?? ''),
    place: String(raw.place ?? raw.city ?? ''),
    description: typeof raw.description === 'string' ? raw.description : '',
    address: String(raw.address ?? raw.city ?? ''),
    type: (raw.type ?? 'appartement') as Listing['type'],
    ch: Number(raw.ch ?? raw.bedrooms ?? 0),
    sdb: Number(raw.sdb ?? raw.bathrooms ?? 0),
    m2: Number(raw.m2 ?? raw.surface ?? 0),
    colors: (raw.colors ?? ['#1E3A8A', '#14B8A6']) as [string, string],
    fav: Boolean(raw.fav),
    mode: (raw.mode ?? (raw.transactionType === 'rent' ? 'louer' : 'acheter')) as Listing['mode'],
    images: normalizeListingImages([raw.images, raw.photos], [
      raw.imageUrl,
      raw.image_url,
      raw.image,
      raw.thumbnail,
      raw.thumbnailUrl,
      raw.thumbnail_url,
      raw.coverImage,
      raw.cover,
      raw.photo,
    ]),
    lat: latitude,
    lng: longitude,
    ...(raw.owner ? {
      owner: {
        id: String(raw.owner.id ?? raw.owner._id),
        name: String(raw.owner.name ?? ''),
        email: String(raw.owner.email ?? ''),
      },
    } : {}),
  };
}

function mapCoordinate(value: unknown, min: number, max: number): number | null {
  if ((typeof value !== 'number' && typeof value !== 'string') || value === '') return null;
  const coordinate = Number(value);
  return Number.isFinite(coordinate) && coordinate >= min && coordinate <= max ? coordinate : null;
}

function mapAdminListing(raw: any): AdminListing {
  const status = raw.status;
  if (status !== 'pending' && status !== 'approved' && status !== 'rejected') {
    throw new Error(`Statut d’annonce inconnu : ${String(status)}`);
  }
  return {
    ...mapListing(raw),
    description: String(raw.description ?? ''),
    address: String(raw.address ?? raw.city ?? ''),
    createdAt: raw.createdAt == null ? null : String(raw.createdAt),
    status,
    ownerName: String(raw.owner?.name ?? raw.ownerName ?? 'Vendeur'),
  };
}

function mapAdminUser(raw: any): AdminUser {
  return {
    id: String(raw.id ?? raw._id ?? ''),
    name: String(raw.name ?? ''),
    email: String(raw.email ?? ''),
    phone: String(raw.phone ?? ''),
    role: String(raw.role ?? 'user'),
    avatar: raw.avatar == null ? null : String(raw.avatar),
    isBlocked: raw.isBlocked === true,
    createdAt: raw.createdAt == null ? null : String(raw.createdAt),
  };
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const payload = await request<any>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim(), password }),
  });
  await setToken(payload.data.token);
  const user = payload.data.user;
  return { role: user.role === 'admin' ? 'admin' : 'client', user };
}

export async function signup(name: string, email: string, password: string): Promise<AuthResult> {
  const payload = await request<any>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
  });
  await setToken(payload.data.token);
  return { role: 'client', user: payload.data.user };
}

export async function forgotPassword(email: string) {
  await request('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email: email.trim() }),
  });
}

export async function resetPassword(email: string, code: string, newPassword: string) {
  const verification = await request<{ data: { resetToken: string } }>(
    '/auth/verify-reset-code',
    {
      method: 'POST',
      body: JSON.stringify({ email: email.trim(), code: code.trim() }),
    },
  );
  await request('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({
      email: email.trim(),
      resetToken: verification.data.resetToken,
      newPassword,
    }),
  });
  await removeToken();
}

export async function logout() {
  await removeToken();
}

export async function getProfile(): Promise<Profile> {
  const payload = await request<any>('/users/profile');
  const user = payload.data.user;
  return {
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    avatar: user.avatar == null ? null : String(user.avatar),
  };
}

export async function updateProfile(profile: Profile) {
  await request('/users/profile', { method: 'PUT', body: JSON.stringify(profile) });
}

export async function updatePassword(currentPassword: string, newPassword: string) {
  const payload = await request<{ data: { token: string } }>('/users/password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  await setToken(payload.data.token);
}

function buildListingQuery(filters?: Filters, limit = 10): URLSearchParams {
  const params = new URLSearchParams();
  params.set('limit', String(limit));
  if (filters?.mode) params.set('transactionType', filters.mode);
  if (filters?.type) params.set('type', filters.type);
  if (filters?.query) params.set('search', filters.query);
  if (filters && filters.minPrice > 0) params.set('minPrice', String(filters.minPrice));
  if (filters && filters.maxPrice < 100000000) params.set('maxPrice', String(filters.maxPrice));
  if (filters?.minCh) params.set('minCh', String(filters.minCh));
  if (filters?.sort) params.set('sort', filters.sort);
  return params;
}

export async function getListings(filters?: Filters, limit = 10): Promise<Listing[]> {
  const params = buildListingQuery(filters, limit);
  const payload = await request<any>(`/properties?${params.toString()}`);
  return (payload.data.properties || []).map(mapListing);
}

export async function getListingsCount(filters?: Filters): Promise<number> {
  const params = buildListingQuery(filters, 1);
  const payload = await request<any>(`/properties?${params.toString()}`);
  return Number(payload.data.total ?? payload.data.count ?? 0);
}

export async function getListing(id: string): Promise<Listing> {
  const payload = await request<any>(`/properties/${encodeURIComponent(id)}`);
  return mapListing(payload.data.property);
}

export async function createListing(
  form: Record<string, unknown>,
  photos: ImagePickerAsset[] = [],
): Promise<{ id: string }> {
  const payload = await request<any>('/properties', { method: 'POST', body: JSON.stringify(form) });
  const id = String(payload.data.property.id ?? payload.data.property._id);
  if (photos.length > 0) {
    try {
      await addListingImages(id, photos);
    } catch (error) {
      const reason = error instanceof Error ? error.message : 'Erreur inconnue';
      throw new Error(`L’annonce a été créée, mais ses photos n’ont pas pu être enregistrées (référence ${id}). ${reason}`);
    }
  }
  return { id };
}

export async function addListingImages(
  propertyId: string,
  photos: ImagePickerAsset[],
): Promise<void> {
  if (photos.length === 0) throw new Error('Choisissez au moins une photo à ajouter.');
  if (photos.length > 5) throw new Error('Une annonce peut contenir au maximum 5 photos par envoi.');
  await uploadListingImages(propertyId, photos);
}

export async function replaceListingImages(
  propertyId: string,
  photos: ImagePickerAsset[],
): Promise<void> {
  if (photos.length === 0) throw new Error('Choisissez au moins une photo à remplacer.');
  if (photos.length > 5) throw new Error('Une annonce peut contenir au maximum 5 photos.');
  await uploadListingImages(propertyId, photos, 'PUT');
}

async function uploadListingImages(
  propertyId: string,
  photos: ImagePickerAsset[],
  method: 'POST' | 'PUT' = 'POST',
): Promise<void> {
  const formData = new FormData();
  for (const [index, photo] of photos.entries()) {
    const extension = photo.mimeType?.split('/')[1] || 'jpg';
    const fileName = photo.fileName || `listing-${index + 1}.${extension}`;
    if (Platform.OS === 'web') {
      let file: Blob | undefined = photo.file;
      if (!file) {
        const response = await fetch(photo.uri);
        if (!response.ok) throw new Error(`Impossible de lire la photo sélectionnée (${response.status}).`);
        file = await response.blob();
      }
      if (!file) throw new Error('Impossible de lire la photo sélectionnée.');
      formData.append('images', file, fileName);
    } else {
      formData.append('images', new File(photo.uri), fileName);
    }
  }
  await request(`/properties/${encodeURIComponent(propertyId)}/images`, {
    method,
    body: formData,
  });
}

export async function getFavorites(): Promise<string[]> {
  const payload = await request<any>('/favorites');
  return (payload.data.properties || []).map((property: any) => String(property.id ?? property._id));
}

export async function getFavoriteListings(): Promise<Listing[]> {
  const payload = await request<any>('/favorites');
  return (payload.data.properties || []).map(mapListing);
}

export async function getMyListings(): Promise<OwnedListing[]> {
  const payload = await request<any>('/properties/mine');
  return (payload.data.properties || []).map((property: any) => ({
    ...mapListing(property),
    status: property.status as OwnedListing['status'],
  }));
}

export async function toggleFavorite(id: string, active: boolean) {
  await request(`/favorites/${encodeURIComponent(id)}`, { method: active ? 'POST' : 'DELETE' });
}

export async function getConversations(): Promise<ConversationPreview[]> {
  const payload = await request<any>('/messages');
  return (payload.data.conversations || []).map((conversation: any) => {
    const name = String(conversation.user?.name ?? 'Utilisateur');
    return {
      userId: String(conversation.user?._id ?? conversation._id),
      name,
      initials: initials(name),
      lastMessage: String(conversation.lastMessage?.content ?? ''),
    };
  });
}

export async function getUnreadMessagesCount(): Promise<number> {
  const payload = await request<any>('/messages/unread-count');
  return Number(payload.data.unreadCount ?? 0);
}

export async function updateUserLanguage(language: 'fr' | 'en' | 'ar'): Promise<void> {
  await request('/users/profile', {
    method: 'PUT',
    body: JSON.stringify({ language }),
  });
}

export async function hasSession(): Promise<boolean> {
  return Boolean(await getToken());
}

export async function getMessages(userId: string): Promise<ChatMessage[]> {
  const payload = await request<any>(`/messages/${encodeURIComponent(userId)}`);
  return (payload.data.messages || []).map((message: any) => ({
    id: String(message._id ?? message.id),
    from: String(message.receiver?._id ?? message.receiver) === userId ? 'me' : 'them',
    text: String(message.content ?? ''),
  }));
}

export async function sendMessage(receiver: string, text: string, property?: string) {
  await request('/messages', {
    method: 'POST',
    body: JSON.stringify({ receiver, content: text, ...(property ? { property } : {}) }),
  });
}

export async function getPendingListings() {
  const payload = await request<any>('/admin/properties/pending');
  return payload.data.properties || [];
}

export async function approveListing(id: string) {
  await request(`/admin/properties/${encodeURIComponent(id)}/approve`, { method: 'PUT' });
}

export async function refuseListing(id: string) {
  await request(`/admin/properties/${encodeURIComponent(id)}/reject`, { method: 'PUT' });
}

export async function getAdminDashboard(): Promise<AdminDashboard> {
  const payload = await request<any>('/admin/dashboard');
  const stats = payload.data.stats;
  return {
    userCount: Number(stats.userCount ?? 0),
    activeCount: Number(stats.activeCount ?? 0),
    pendingCount: Number(stats.pendingCount ?? 0),
    rejectedCount: Number(stats.rejectedCount ?? 0),
    pendingProperties: (payload.data.pendingProperties || []).map(mapAdminListing),
  };
}

export async function getAdminListings(status?: AdminListingStatus): Promise<AdminListing[]> {
  const query = status ? `?status=${encodeURIComponent(status)}` : '';
  const payload = await request<any>(`/admin/properties${query}`);
  return (payload.data.properties || []).map(mapAdminListing);
}

export async function getAdminUsers(): Promise<AdminUser[]> {
  const payload = await request<any>('/admin/users');
  return (payload.data.users || []).map(mapAdminUser);
}

export async function getAdminUserDetails(id: string): Promise<AdminUserDetails> {
  const payload = await request<any>(`/admin/users/${encodeURIComponent(id)}`);
  return {
    ...mapAdminUser(payload.data.user),
    propertyCount: Number(payload.data.stats?.propertyCount ?? 0),
    favoriteCount: Number(payload.data.stats?.favoriteCount ?? 0),
  };
}

export async function setAdminUserBlocked(id: string, blocked: boolean): Promise<AdminUser> {
  const payload = await request<any>(`/admin/users/${encodeURIComponent(id)}/block`, {
    method: 'PUT',
    body: JSON.stringify({ blocked }),
  });
  return mapAdminUser(payload.data.user);
}

export async function getNotifications(): Promise<NotificationFeed> {
  const payload = await request<any>('/notifications');
  return {
    unreadCount: Number(payload.data.unreadCount ?? 0),
    notifications: (payload.data.notifications || []).map((notification: any) => ({
      id: String(notification.id ?? notification._id),
      type: String(notification.type ?? ''),
      title: String(notification.title ?? ''),
      message: String(notification.message ?? ''),
      data: Object.fromEntries(
        Object.entries(notification.data ?? {}).map(([key, value]) => [key, String(value)])
      ),
      read: notification.read === true,
      createdAt: String(notification.createdAt ?? ''),
    })),
  };
}

export async function markNotificationRead(id: string) {
  await request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT' });
}

export async function markAllNotificationsRead() {
  await request('/notifications/read-all', { method: 'PUT' });
}

export async function registerDeviceToken(token: string, device: string) {
  await request('/notifications/device-token', {
    method: 'POST',
    body: JSON.stringify({ token, device }),
  });
}

export async function unregisterDeviceToken(token: string) {
  await request('/notifications/device-token', {
    method: 'DELETE',
    body: JSON.stringify({ token }),
  });
}

export { Constants };
