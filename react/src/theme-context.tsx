import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { C, DARK_C } from './theme';

type ThemeColors = typeof C;
type ThemeContextValue = {
  colors: ThemeColors;
  dark: boolean;
  ready: boolean;
  setDarkMode: (enabled: boolean) => Promise<void>;
};

const storageKey = 'darimmo.theme';
const ThemeContext = createContext<ThemeContextValue | null>(null);

async function readDarkMode(): Promise<boolean> {
  const value = Platform.OS === 'web'
    ? globalThis.localStorage.getItem(storageKey)
    : await SecureStore.getItemAsync(storageKey);
  return value === 'dark';
}

async function saveDarkMode(enabled: boolean): Promise<void> {
  const value = enabled ? 'dark' : 'light';
  if (Platform.OS === 'web') {
    globalThis.localStorage.setItem(storageKey, value);
    return;
  }
  await SecureStore.setItemAsync(storageKey, value);
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    readDarkMode()
      .then((enabled) => {
        if (active) setDark(enabled);
      })
      .catch((error) => {
        console.error('Unable to load saved theme preference.', error);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const setDarkMode = useCallback(async (enabled: boolean) => {
    setDark(enabled);
    await saveDarkMode(enabled);
  }, []);

  const value = useMemo(
    () => ({ colors: dark ? DARK_C : C, dark, ready, setDarkMode }),
    [dark, ready, setDarkMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used within ThemeProvider');
  return value;
}

export function useThemeStyles<T>(createStyles: (colors: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => createStyles(colors), [colors, createStyles]);
}

export type { ThemeColors };
