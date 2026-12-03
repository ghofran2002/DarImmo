import { describe, expect, it, vi } from 'vitest';
import { formatListingPrice, translateText } from './i18n';

vi.mock('react-native', () => ({
  Alert: { alert: vi.fn() },
  I18nManager: { allowRTL: vi.fn(), forceRTL: vi.fn() },
  Platform: { OS: 'web' },
  Text: () => null,
  TextInput: () => null,
}));
vi.mock('expo-secure-store', () => ({
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
}));
vi.mock('./api', () => ({
  hasSession: vi.fn(),
  updateUserLanguage: vi.fn(),
}));

describe('localization', () => {
  it('translates notification labels to English and Arabic', () => {
    expect(translateText('Notifications', 'en')).toBe('Notifications');
    expect(translateText('Notifications', 'ar')).toBe('الإشعارات');
    expect(translateText('Non lu', 'ar')).toBe('غير مقروء');
  });

  it('formats listing prices and rent periods for the selected language', () => {
    expect(formatListingPrice(125000, 'louer', 'en')).toBe('125,000 TND / month');
    expect(formatListingPrice(125000, 'louer', 'fr')).toContain('DT / mois');
    expect(formatListingPrice(125000, 'louer', 'ar')).toContain('د.ت / شهريًا');
  });
});
