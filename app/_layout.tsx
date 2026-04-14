import { QueryClientProvider } from '@tanstack/react-query';
import 'react-native-reanimated';
import { Provider } from 'react-redux';

import RootNavigationShell from '@/components/root-navigation-shell';
import { queryClient } from '@/src/query/queryClient';
import { store } from '@/src/store';

export const unstable_settings = {
  anchor: '(auth)',
};

const RootLayout = () => (
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <RootNavigationShell />
    </QueryClientProvider>
  </Provider>
);

export default RootLayout;
