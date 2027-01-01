import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import AssistantScreen from '../screens/AssistantScreen';
import HistoryScreen from '../screens/HistoryScreen';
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
          tabBarStyle: { backgroundColor: THEME.card, borderTopColor: THEME.cardBorder },
          tabBarActiveTintColor: THEME.primary,
          tabBarInactiveTintColor: THEME.muted,
        }}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Assistant" component={AssistantScreen} />
        <Tab.Screen name="History" component={HistoryScreen} />
        <Tab.Screen name="Integrations" component={IntegrationsScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
