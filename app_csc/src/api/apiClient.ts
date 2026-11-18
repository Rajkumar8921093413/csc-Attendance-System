import axios from 'axios';
import * as SecureStore from 'expo-secure-store';

// Replace with your machine's local IP address when running on a physical device.
// Use 'http://10.0.2.2:8000/api' for Android Emulator.
// In production, set EXPO_PUBLIC_API_URL in your .env file
export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://api-admin-csc.ramsenterprises.com/api'; 

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
});

// Request interceptor to attach token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await SecureStore.getItemAsync('auth_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle 401s (e.g., logout user)
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Token expired or invalid
      await SecureStore.deleteItemAsync('auth_token');
      // We could trigger a global state reset here or redirect to login
    }
    return Promise.reject(error);
  }
);

export default apiClient;
