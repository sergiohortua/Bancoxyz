import { useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useAppSelector } from '@/src/store/hooks';

export const useAuthGuard = () => {
  const token = useAppSelector((s) => s.auth.token);
  const segments = useSegments();
  const router = useRouter();
  const rootNavigation = useRootNavigationState();

  useEffect(() => {
    if (!rootNavigation?.key) {
      return;
    }

    const group = segments[0];
    if (!group) {
      return;
    }

    if (group === 'modal') {
      return;
    }

    const shouldSendToLogin = !token && group === '(app)';
    const shouldSendToApp = Boolean(token) && group === '(auth)';
    if (!shouldSendToLogin && !shouldSendToApp) {
      return;
    }

    const id = setTimeout(() => {
      if (shouldSendToLogin) {
        router.replace('/login');
      } else if (shouldSendToApp) {
        router.replace('/(app)');
      }
    }, 0);

    return () => clearTimeout(id);
  }, [token, segments, router, rootNavigation?.key]);
};
