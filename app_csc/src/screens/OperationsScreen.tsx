import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Calendar } from 'react-native-calendars';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';

export default function OperationsScreen() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<any>(null);
  const [selectedDates, setSelectedDates] = useState<{[key: string]: any}>({});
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
          setSelectedDates({});
        }
      } catch (settingsError) {
        // Ignore, user just doesn't have permission to view settings
      }

    } catch (err: any) {
      console.error('Error fetching operations', err);
      setError(err?.response?.data?.message || 'Failed to load operations data. Please try again.');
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

  const onDayPress = (day: any) => {
    const dateString = day.dateString;
    const newSelected = { ...selectedDates };
    if (newSelected[dateString]) {
      delete newSelected[dateString];
    } else {
      newSelected[dateString] = { selected: true, selectedColor: COLORS.primary };
    }
    setSelectedDates(newSelected);
  };

  const saveLockDate = async () => {
    setSavingLock(true);
    try {
      const selectedKeys = Object.keys(selectedDates);
      if (selectedKeys.length === 0) {
        Alert.alert('Empty', 'Please select at least one date from the calendar');
        setSavingLock(false);
        return;
      }

      const currentDates = settings?.unlocked_attendance_dates || [];
      const newDates = selectedKeys.filter(d => !currentDates.includes(d));
      
      if (newDates.length === 0) {
        Alert.alert('Already Unlocked', 'All selected dates are already unlocked.');
        setSavingLock(false);
        return;
      }

      const updatedDates = [...currentDates, ...newDates];

      await apiClient.post('/settings/profile', {
        unlocked_attendance_dates: JSON.stringify(updatedDates)
      });
      
      const settingsRes = await apiClient.get('/settings/profile');
      if (settingsRes.data?.profile) {
        setSettings(settingsRes.data.profile);
        setSelectedDates({});
      }
    } catch (error: any) {
      console.error('Error saving lock date', error);
      Alert.alert('Error', error?.response?.data?.message || 'Failed to unlock dates');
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

  if (error || !data) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background, padding: 20 }}>
        <Ionicons name="cloud-offline-outline" size={64} color={COLORS.danger} style={{ marginBottom: 16 }} />
        <Text style={[globalStyles.titleText, { textAlign: 'center', color: COLORS.danger, marginBottom: 8 }]}>Connection Error</Text>
        <Text style={{ textAlign: 'center', color: COLORS.textMuted, marginBottom: 24 }}>{error || 'Unable to connect to the server.'}</Text>
        <TouchableOpacity style={globalStyles.buttonPrimary} onPress={fetchOperations}>
          <Text style={globalStyles.buttonText}>Retry Connection</Text>
        </TouchableOpacity>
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
              Tap multiple dates on the calendar below to explicitly unlock them for staff editing.
            </Text>

            <View style={{ marginBottom: 16 }}>
              <Calendar
                onDayPress={onDayPress}
                markedDates={selectedDates}
                theme={{
                  calendarBackground: 'rgba(255,255,255,0.02)',
                  textSectionTitleColor: COLORS.textMuted,
                  selectedDayBackgroundColor: COLORS.primary,
                  selectedDayTextColor: '#ffffff',
                  todayTextColor: COLORS.primary,
                  dayTextColor: COLORS.text,
                  textDisabledColor: 'rgba(255,255,255,0.2)',
                  monthTextColor: COLORS.text,
                  arrowColor: COLORS.primary,
                }}
                style={{ borderRadius: 12, borderWidth: 1, borderColor: COLORS.borderGlass }}
              />
            </View>

            <TouchableOpacity 
              onPress={saveLockDate} 
              disabled={savingLock}
              style={[globalStyles.buttonPrimary, { paddingVertical: 12, paddingHorizontal: 20, marginBottom: 16, opacity: savingLock ? 0.7 : 1, backgroundColor: COLORS.success }]}
            >
              {savingLock ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Text style={globalStyles.buttonText}>Unlock Selected Dates</Text>
              )}
            </TouchableOpacity>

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
