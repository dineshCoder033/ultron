import React from 'react';
import { StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../screens/HomeScreen';
import MemoryScreen from '../screens/MemoryScreen';
import HistoryScreen from '../screens/HistoryScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { THEME } from '../constants/theme';

const Tab = createBottomTabNavigator();

function TabIcon({ name, color }) {
  if (name === 'Core') {
    return (
      <View style={[iconStyles.ring, { borderColor: color }]}>
        <View style={[iconStyles.dot, { backgroundColor: color }]} />
      </View>
    );
  }
  if (name === 'Memory') {
    return (
      <View style={iconStyles.stack}>
        <View style={[iconStyles.layer, { backgroundColor: color }]} />
        <View style={[iconStyles.layer, { backgroundColor: color, opacity: 0.72 }]} />
        <View style={[iconStyles.layer, { backgroundColor: color, opacity: 0.45 }]} />
      </View>
    );
  }
  if (name === 'Activity') {
    return (
      <View style={iconStyles.bars}>
        <View style={[iconStyles.barSmall, { backgroundColor: color }]} />
        <View style={[iconStyles.barTall, { backgroundColor: color }]} />
        <View style={[iconStyles.barMid, { backgroundColor: color }]} />
      </View>
    );
  }
  return (
    <View style={[iconStyles.ring, { borderColor: color, borderRadius: 5 }]}>
      <View style={[iconStyles.dot, { backgroundColor: color, borderRadius: 2 }]} />
    </View>
  );
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarIcon: ({ color }) => <TabIcon name={route.name} color={color} />,
          tabBarStyle: {
            backgroundColor: '#09090C',
            borderTopColor: THEME.cardBorder,
            borderTopWidth: 1,
            height: 74,
            paddingBottom: 18,
            paddingTop: 8,
          },
          tabBarActiveTintColor: THEME.primary,
          tabBarInactiveTintColor: THEME.muted,
          tabBarLabelStyle: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6 },
        })}
      >
        <Tab.Screen name="Core" component={HomeScreen} />
        <Tab.Screen name="Memory" component={MemoryScreen} />
        <Tab.Screen name="Activity" component={HistoryScreen} />
        <Tab.Screen name="System" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const iconStyles = StyleSheet.create({
  ring: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  stack: {
    width: 18,
    height: 16,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  layer: {
    width: 18,
    height: 3.2,
    borderRadius: 2,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 18,
    gap: 3,
  },
  barSmall: { width: 4, height: 8, borderRadius: 2 },
  barTall: { width: 4, height: 17, borderRadius: 2 },
  barMid: { width: 4, height: 12, borderRadius: 2 },
});
