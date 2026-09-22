import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, SafeAreaView, ActivityIndicator, TextInput, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';

export default function OperationsScreen() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [settings, setSettings] = useState<any>(null);
  const [lockDateInput, setLockDateInput] = useState('');
  const [savingLock, setSavingLock] = useState(false);

  const fetchOperations = async () => {
    try {
      const response = await apiClient.get('/overview-dashboard');
      setData(response.data);
      
      // Try to fetch settings (will fail gracefully for non-admins)
      try {
        const settingsRes = await apiClient.get('/settings/profile');
        if (settingsRes.data?.profile) {
          setSettings(settingsRes.data.profile);
          setLockDateInput('');
        }
      } catch (settingsError) {
        // Ignore, user just doesn't have permission to view settings
      }

    } catch (error) {
      console.error('Error fetching operations', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOperations();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchOperations();
  };

  const saveLockDate = async () => {
    setSavingLock(true);
    try {
      if (lockDateInput && !/^\d{4}-\d{2}-\d{2}$/.test(lockDateInput)) {
        Alert.alert('Invalid Format', 'Please enter date as YYYY-MM-DD');
        setSavingLock(false);
        return;
      }

      const currentDates = settings?.unlocked_attendance_dates || [];
      if (currentDates.includes(lockDateInput)) {
        Alert.alert('Already Unlocked', 'This date is already unlocked.');
        setSavingLock(false);
        return;
      }

      const updatedDates = [...currentDates, lockDateInput];

      await apiClient.post('/settings/profile', {
        unlocked_attendance_dates: JSON.stringify(updatedDates)
      });
      
      const settingsRes = await apiClient.get('/settings/profile');
      if (settingsRes.data?.profile) {
        setSettings(settingsRes.data.profile);
        setLockDateInput('');
      }
    } catch (error: any) {
      console.error('Error saving lock date', error);
      Alert.alert('Error', error?.response?.data?.message || 'Failed to unlock date');
    } finally {
      setSavingLock(false);
    }
  };

  const removeLockDate = async (dateToRemove: string) => {
    try {
      const currentDates = settings?.unlocked_attendance_dates || [];
      const updatedDates = currentDates.filter((d: string) => d !== dateToRemove);

      await apiClient.post('/settings/profile', {
        unlocked_attendance_dates: JSON.stringify(updatedDates)
      });
      
      const settingsRes = await apiClient.get('/settings/profile');
      if (settingsRes.data?.profile) {
        setSettings(settingsRes.data.profile);
      }
    } catch (error: any) {
      console.error('Error removing lock date', error);
      Alert.alert('Error', 'Failed to lock date');
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const recentAdmissions = data?.recent_admissions || [];

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <ScrollView 
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        <View style={{ marginBottom: 24, marginTop: 10 }}>
          <Text style={globalStyles.headerText}>Operations</Text>
          <Text style={globalStyles.subHeaderText}>Admissions and Daily Activity</Text>
        </View>

        <Text style={globalStyles.titleText}>Recent Admissions</Text>
        <View style={globalStyles.glassCard}>
          {recentAdmissions.length === 0 ? (
            <Text style={{ color: COLORS.textMuted }}>No recent admissions.</Text>
          ) : (
            recentAdmissions.map((student: any, index: number) => {
              const dateObj = new Date(student.created_at);
              const dateStr = dateObj.toLocaleDateString();
              
              return (
                <View key={index} style={{ 
                  flexDirection: 'row', 
                  justifyContent: 'space-between', 
                  alignItems: 'center',
                  paddingVertical: 12,
                  borderBottomWidth: index === recentAdmissions.length - 1 ? 0 : 1,
                  borderBottomColor: COLORS.borderGlass
                }}>
                  <View>
                    <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>
                      {student.first_name} {student.last_name}
                    </Text>
                    <Text style={{ color: COLORS.primary, fontSize: 13, marginTop: 4, fontWeight: '500' }}>
                      {student.package_name || 'No Package'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>
                      {dateStr}
                    </Text>
                    <Text style={{ color: COLORS.textMuted, fontSize: 11, marginTop: 2 }}>
                      {student.enrollment_no}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={[globalStyles.glassCard, { marginTop: 16 }]}>
           <Text style={globalStyles.titleText}>Staff & Batches Overview</Text>
           <Text style={{ color: COLORS.textMuted, marginBottom: 12 }}>
             Detailed operations metrics are available in the web dashboard.
           </Text>
           <View style={globalStyles.flexRowBetween}>
            <View style={{ alignItems: 'center', padding: 10, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, flex: 1, marginRight: 8 }}>
               <Ionicons name="people" size={24} color={COLORS.secondary} />
               <Text style={[globalStyles.valueText, { fontSize: 20, marginTop: 8 }]}>{data?.quick_stats?.active_staff || 0}</Text>
               <Text style={[globalStyles.label, { fontSize: 12 }]}>Total Staff</Text>
            </View>
            <View style={{ alignItems: 'center', padding: 10, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, flex: 1, marginLeft: 8 }}>
               <Ionicons name="calendar" size={24} color={COLORS.warning} />
               <Text style={[globalStyles.valueText, { fontSize: 20, marginTop: 8 }]}>{data?.quick_stats?.active_batches || 0}</Text>
               <Text style={[globalStyles.label, { fontSize: 12 }]}>Active Batches</Text>
            </View>
           </View>
        </View>

        {settings && (
          <View style={[globalStyles.glassCard, { marginTop: 16, borderColor: COLORS.warning, borderWidth: 1 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Ionicons name="lock-closed" size={20} color={COLORS.warning} style={{ marginRight: 8 }} />
              <Text style={[globalStyles.titleText, { marginBottom: 0, color: COLORS.warning }]}>Attendance Date Lock</Text>
            </View>
            
            <Text style={{ color: COLORS.textMuted, fontSize: 13, marginBottom: 12, lineHeight: 18 }}>
              Past dates are locked automatically. Select a date below to explicitly unlock it for staff editing.
            </Text>

            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <TextInput 
                style={[globalStyles.input, { flex: 1, marginRight: 12, marginBottom: 0 }]}
                value={lockDateInput}
                onChangeText={setLockDateInput}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numbers-and-punctuation"
              />
              <TouchableOpacity 
                onPress={saveLockDate} 
                disabled={savingLock}
                style={[globalStyles.buttonPrimary, { paddingVertical: 12, paddingHorizontal: 20, marginBottom: 0, opacity: savingLock ? 0.7 : 1, backgroundColor: COLORS.success }]}
              >
                {savingLock ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={globalStyles.buttonText}>Unlock Date</Text>
                )}
              </TouchableOpacity>
            </View>

            {settings.unlocked_attendance_dates && settings.unlocked_attendance_dates.length > 0 && (
              <View>
                <Text style={{ color: COLORS.textMuted, fontSize: 12, fontWeight: '600', marginBottom: 8 }}>Currently Unlocked Past Dates:</Text>
                {settings.unlocked_attendance_dates.map((date: string) => (
                  <View key={date} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'rgba(255,255,255,0.05)', padding: 12, borderRadius: 8, marginBottom: 8, borderWidth: 1, borderColor: COLORS.borderGlass }}>
                    <Text style={{ color: COLORS.text, fontSize: 14, fontWeight: '500' }}>{date}</Text>
                    <TouchableOpacity onPress={() => removeLockDate(date)}>
                      <Text style={{ color: COLORS.danger, fontSize: 13, fontWeight: 'bold' }}>Lock Now</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}
