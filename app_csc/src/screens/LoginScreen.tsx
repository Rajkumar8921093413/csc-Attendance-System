import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';

export default function LoginScreen({ route }: any) {
  const { setToken } = route.params;
  
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('password');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('/login', {
        email,
        password,
        device_name: 'Owner Mobile App'
      });

      if (response.data.success && response.data.token) {
        await SecureStore.setItemAsync('auth_token', response.data.token);
        setToken(response.data.token);
      } else {
        Alert.alert('Login Failed', response.data.message || 'Invalid credentials');
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || 'Failed to connect to the server. Make sure BASE_URL is set to your PC\'s IP address.';
      Alert.alert('Login Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <KeyboardAvoidingView 
        style={{ flex: 1, justifyContent: 'center', padding: 24 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={{ marginBottom: 40 }}>
          <Text style={[
            globalStyles.headerText, 
            { 
              color: '#FDE047', // Yellow
              fontSize: 42, 
              fontWeight: '900',
              textShadowColor: '#2563EB', // Blue outline/shadow
              textShadowOffset: { width: 0, height: 0 },
              textShadowRadius: 8
            }
          ]}>CSC</Text>
          <Text style={globalStyles.headerText}>Owner Portal</Text>
          <Text style={globalStyles.subHeaderText}>Sign in to view your business dashboard.</Text>
        </View>

        <View style={globalStyles.glassCard}>
          <Text style={globalStyles.label}>Email Address</Text>
          <TextInput
            style={globalStyles.input}
            placeholder="admin@example.com"
            placeholderTextColor={COLORS.textMuted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={globalStyles.label}>Password</Text>
          <TextInput
            style={globalStyles.input}
            placeholder="••••••••"
            placeholderTextColor={COLORS.textMuted}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <TouchableOpacity 
            style={[globalStyles.buttonPrimary, { marginTop: 16 }]} 
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={globalStyles.buttonText}>Secure Login</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
