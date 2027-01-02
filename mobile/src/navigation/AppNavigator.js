import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import AssistantScreen from '../screens/AssistantScreen';
import HistoryScreen from '../screens/HistoryScreen';
import MemoryScreen from '../screens/MemoryScreen';
import IntegrationsScreen from '../screens/IntegrationsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { THEME } from '../constants/theme';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: THEME.card,
            borderTopColor: THEME.cardBorder,
            borderTopWidth: 1,
          },
          tabBarActiveTintColor: THEME.primary,
          tabBarInactiveTintColor: THEME.muted,
          tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
        }}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Console" component={AssistantScreen} />
        <Tab.Screen name="Memory" component={MemoryScreen} />
        <Tab.Screen name="History" component={HistoryScreen} />
        <Tab.Screen name="Services" component={IntegrationsScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
