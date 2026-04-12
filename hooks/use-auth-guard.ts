import { useEffect } from 'react';
import { useRouter, useSegments } from 'expo-router';

import { useAppSelector } from '@/src/store/hooks';

export const useAuthGuard = () => {
  const token = useAppSelector((s) => s.auth.token);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const group = segments[0];
    if (!group) {
      return;
    }

    if (group === 'modal') {
      return;
    }

    if (!token && group === '(app)') {
      router.replace('/login');
    }
    if (token && group === '(auth)') {
      router.replace('/(app)');
    }
  }, [token, segments, router]);
};
