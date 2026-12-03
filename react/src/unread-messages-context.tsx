import { AppState } from 'react-native';
import * as Notifications from 'expo-notifications';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'expo-router';
import { getUnreadMessagesCount, hasSession } from './api';

type UnreadMessagesContextValue = {
  unreadCount: number;
  refreshUnreadCount: () => Promise<void>;
};

const UnreadMessagesContext = createContext<UnreadMessagesContextValue | null>(null);

export function UnreadMessagesProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);
  const authenticatedScreen = !['/', '/login', '/signup', '/admin-login', '/mot-de-passe-oublie'].includes(pathname);

  const refreshUnreadCount = useCallback(async () => {
    try {
      if (!(await hasSession())) {
        setUnreadCount(0);
        return;
      }
      setUnreadCount(await getUnreadMessagesCount());
    } catch (error) {
      console.error('Unable to refresh unread message count.', error);
    }
  }, []);

  useEffect(() => {
    if (!authenticatedScreen) return;

    const initialRefreshId = setTimeout(() => {
      void refreshUnreadCount();
    }, 0);
    const intervalId = setInterval(() => {
      if (AppState.currentState === 'active') void refreshUnreadCount();
    }, 15000);
    const appStateSubscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refreshUnreadCount();
    });
    const notificationSubscription = Notifications.addNotificationReceivedListener((notification) => {
      if (notification.request.content.data?.type === 'message') void refreshUnreadCount();
    });

    return () => {
      clearTimeout(initialRefreshId);
      clearInterval(intervalId);
      appStateSubscription.remove();
      notificationSubscription.remove();
    };
  }, [authenticatedScreen, refreshUnreadCount]);

  const value = useMemo(
    () => ({ unreadCount: authenticatedScreen ? unreadCount : 0, refreshUnreadCount }),
    [authenticatedScreen, unreadCount, refreshUnreadCount],
  );
  return <UnreadMessagesContext.Provider value={value}>{children}</UnreadMessagesContext.Provider>;
}

export function useUnreadMessages() {
  const value = useContext(UnreadMessagesContext);
  if (!value) throw new Error('useUnreadMessages must be used within UnreadMessagesProvider');
  return value;
}
