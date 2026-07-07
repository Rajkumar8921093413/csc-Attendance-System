import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';

const AdminAuthScreen = ({ navigation }: any) => {
  const [pin, setPin] = useState('');

  const handleLogin = () => {
    if (pin === '1234') { // Mock PIN
      navigation.replace('AdminEnroll');
    } else {
      Alert.alert('Error', 'Invalid Admin PIN');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Admin Access</Text>
        <Text style={styles.subtitle}>Enter PIN to access Enrollment Mode</Text>
        
        <TextInput
          style={styles.input}
          secureTextEntry
          keyboardType="numeric"
          maxLength={4}
          value={pin}
          onChangeText={setPin}
          placeholder="* * * *"
          placeholderTextColor="#64748b"
        />

        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={[styles.button, styles.cancelBtn]} 
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.btnText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.button, styles.loginBtn]} 
            onPress={handleLogin}
          >
            <Text style={styles.btnText}>Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#1e293b',
    padding: 32,
    borderRadius: 16,
    width: 400,
    alignItems: 'center',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    color: '#94a3b8',
    marginBottom: 24,
  },
  input: {
    backgroundColor: '#0f172a',
    width: '100%',
    height: 60,
    borderRadius: 8,
    color: '#fff',
    fontSize: 24,
    textAlign: 'center',
    letterSpacing: 8,
    marginBottom: 32,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    backgroundColor: '#334155',
  },
  loginBtn: {
    backgroundColor: '#3b82f6',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  }
});

export default AdminAuthScreen;
