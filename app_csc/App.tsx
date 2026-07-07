import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import KioskScreen from './src/screens/KioskScreen';
import AdminAuthScreen from './src/screens/AdminAuthScreen';
import AdminEnrollScreen from './src/screens/AdminEnrollScreen';

const Stack = createStackNavigator();

function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Kiosk" component={KioskScreen} />
        <Stack.Screen name="AdminAuth" component={AdminAuthScreen} />
        <Stack.Screen name="AdminEnroll" component={AdminEnrollScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default App;
