import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as SecureStore from 'expo-secure-store';
import { ActivityIndicator, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../styles/theme';

import LoginScreen from '../screens/LoginScreen';
import HomeScreen from '../screens/HomeScreen';
import FinancialsScreen from '../screens/FinancialsScreen';
import OperationsScreen from '../screens/OperationsScreen';
import TimetableScreen from '../screens/TimetableScreen';
import StaffAttendanceScreen from '../screens/StaffAttendanceScreen';
import ExpensesScreen from '../screens/ExpensesScreen';

export type RootStackParamList = {
  Login: { setToken: React.Dispatch<React.SetStateAction<string | null>> };
  MainTabs: undefined;
  Expenses: undefined;
};

export type TabParamList = {
  Home: undefined;
  Financials: undefined;
  Operations: undefined;
  Timetable: undefined;
  Staff: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const MainTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: COLORS.background,
          borderTopWidth: 1,
          borderTopColor: COLORS.borderGlass,
          elevation: 0,
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap = 'help';
          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Financials') {
            iconName = focused ? 'wallet' : 'wallet-outline';
          } else if (route.name === 'Operations') {
            iconName = focused ? 'briefcase' : 'briefcase-outline';
          } else if (route.name === 'Timetable') {
            iconName = focused ? 'calendar' : 'calendar-outline';
          } else if (route.name === 'Staff') {
            iconName = focused ? 'people' : 'people-outline';
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: 'Overview' }} />
      <Tab.Screen name="Timetable" component={TimetableScreen} />
      <Tab.Screen name="Staff" component={StaffAttendanceScreen} options={{ title: 'Staff' }} />
      <Tab.Screen name="Financials" component={FinancialsScreen} />
      <Tab.Screen name="Operations" component={OperationsScreen} />
    </Tab.Navigator>
  );
};

export default function AppNavigator() {
  const [isLoading, setIsLoading] = useState(true);
  const [userToken, setUserToken] = useState<string | null>(null);

  useEffect(() => {
    const bootstrapAsync = async () => {
      try {
        const token = await SecureStore.getItemAsync('auth_token');
        setUserToken(token);
      } catch (e) {
        // Restoring token failed
      }
      setIsLoading(false);
    };

    bootstrapAsync();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {userToken == null ? (
          <Stack.Screen 
            name="Login" 
            component={LoginScreen}
            initialParams={{ setToken: setUserToken }} 
          />
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="Expenses" component={ExpensesScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
