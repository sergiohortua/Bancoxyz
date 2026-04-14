import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { BankTabIcon } from '@/components/bank-tab-icon';
import { HapticTab } from '@/components/haptic-tab';
import { BankTheme, bankTabBarStyle } from '@/constants/bank-theme';

const AppLayout = () => {
  return (
    <>
      <StatusBar style="light" />
      <Tabs
      screenOptions={{
        tabBarActiveTintColor: BankTheme.accent,
        tabBarInactiveTintColor: BankTheme.textMuted,
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarStyle: bankTabBarStyle,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '700',
          marginBottom: 4,
        },
        tabBarItemStyle: {
          paddingTop: 4,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color, focused }) => <BankTabIcon focused={focused} name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="transfers"
        options={{
          title: 'Transferir',
          tabBarIcon: ({ color, focused }) => (
            <BankTabIcon focused={focused} name="transfer" color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Historial',
          tabBarIcon: ({ color, focused }) => (
            <BankTabIcon focused={focused} name="history" color={color} />
          ),
        }}
      />
    </Tabs>
    </>
  );
};

export default AppLayout;
