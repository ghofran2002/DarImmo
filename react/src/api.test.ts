import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ImagePickerAsset } from 'expo-image-picker';
import { addListingImages, replaceListingImages, resetPassword, updatePassword } from './api';

vi.mock('expo-constants', () => ({ default: { expoConfig: null } }));
vi.mock('expo-file-system', () => ({ File: class File {} }));
vi.mock('expo-secure-store', () => ({
  deleteItemAsync: vi.fn(),
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
}));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('password reset API flow', () => {
  it('verifies the OTP before exchanging the resulting reset token', async () => {
    const storage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: { resetToken: 'one-time-reset-token' } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ data: {} }),
      });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('sessionStorage', storage);

    await resetPassword(' person@example.com ', '123456', 'NewPassword2');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain('/auth/verify-reset-code');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      email: 'person@example.com',
      code: '123456',
    });
    expect(fetchMock.mock.calls[1][0]).toContain('/auth/reset-password');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toEqual({
      email: 'person@example.com',
      resetToken: 'one-time-reset-token',
      newPassword: 'NewPassword2',
    });
    expect(storage.removeItem).toHaveBeenCalledWith('darimmo.jwt');
  });

  it('stores the rotated token returned after an authenticated password change', async () => {
    const storage = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    };
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ data: { token: 'rotated-session-token' } }),
      }),
    );
    vi.stubGlobal('sessionStorage', storage);

    await updatePassword('CurrentPassword1', 'NewPassword2');

    expect(storage.setItem).toHaveBeenCalledWith(
      'darimmo.jwt',
      'rotated-session-token',
    );
  });
});

describe('property image API flow', () => {
  it('uploads original local files to an existing property for reimport', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: {} }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn(() => 'owner-token'),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });

    const photo = {
      uri: 'blob:original-photo',
      fileName: 'original.jpg',
      mimeType: 'image/jpeg',
      file: new Blob(['original-image']),
    } as ImagePickerAsset;
    await addListingImages('property/1', [photo]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('/properties/property%2F1/images');
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
    expect(fetchMock.mock.calls[0][1].headers.get('Authorization')).toBe('Bearer owner-token');
    expect(fetchMock.mock.calls[0][1].body).toBeInstanceOf(FormData);
  });

  it('uses the replacement endpoint and rejects empty replacements', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: {} }),
    });
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('sessionStorage', {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    });
    const photo = {
      uri: 'blob:replacement-photo',
      fileName: 'replacement.jpg',
      mimeType: 'image/jpeg',
      file: new Blob(['replacement-image']),
    } as ImagePickerAsset;

    await expect(replaceListingImages('property-2', [])).rejects.toThrow('Choisissez au moins une photo');
    await replaceListingImages('property-2', [photo]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('/properties/property-2/images');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
  });
});
