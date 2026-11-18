import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';
import { RootStackParamList } from '../navigation/AppNavigator';

export default function FinancialsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchFinancials = async () => {
    try {
      const response = await apiClient.get('/overview-dashboard');
      setData(response.data);
    } catch (error) {
      console.error('Error fetching financials', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchFinancials();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchFinancials();
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const topDefaulters = data?.top_defaulters || [];
  const overallRevenue = data?.overall?.revenue?.collected || 0;
  const overallPending = data?.overall?.revenue?.pending || 0;

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <ScrollView 
        contentContainerStyle={{ padding: 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        <View style={{ marginBottom: 24, marginTop: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={globalStyles.headerText}>Financials</Text>
            <Text style={globalStyles.subHeaderText}>Revenue, Expenses, and Dues</Text>
          </View>
          <TouchableOpacity 
            onPress={() => navigation.navigate('Expenses')}
            style={{ 
              backgroundColor: 'rgba(245, 158, 11, 0.1)', 
              paddingHorizontal: 12, paddingVertical: 8, 
              borderRadius: 8, 
              borderWidth: 1, borderColor: 'rgba(245, 158, 11, 0.3)',
              flexDirection: 'row', alignItems: 'center'
            }}
          >
            <Ionicons name="receipt-outline" size={16} color={COLORS.warning} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.warning, fontWeight: '600', fontSize: 13 }}>Expenses</Text>
          </TouchableOpacity>
        </View>

        {/* Overall Collections */}
        <View style={[globalStyles.glassCard, { backgroundColor: 'rgba(16, 185, 129, 0.1)', borderColor: 'rgba(16, 185, 129, 0.3)' }]}>
          <Text style={[globalStyles.label, { color: COLORS.success }]}>Total All-Time Collected</Text>
          <Text style={[globalStyles.valueText, { color: COLORS.success, fontSize: 36, marginTop: 8 }]}>₹{overallRevenue}</Text>
        </View>

        <View style={[globalStyles.glassCard, { backgroundColor: 'rgba(239, 68, 68, 0.1)', borderColor: 'rgba(239, 68, 68, 0.3)' }]}>
          <Text style={[globalStyles.label, { color: COLORS.danger }]}>Total All-Time Pending Dues</Text>
          <Text style={[globalStyles.valueText, { color: COLORS.danger, fontSize: 32, marginTop: 8 }]}>₹{overallPending}</Text>
        </View>

        {/* Top Defaulters */}
        <Text style={[globalStyles.titleText, { marginTop: 16 }]}>Top Defaulters</Text>
        <View style={globalStyles.glassCard}>
          {topDefaulters.length === 0 ? (
            <Text style={{ color: COLORS.textMuted }}>No pending dues.</Text>
          ) : (
            topDefaulters.map((student: any, index: number) => (
              <View key={index} style={{ 
                flexDirection: 'row', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                paddingVertical: 12,
                borderBottomWidth: index === topDefaulters.length - 1 ? 0 : 1,
                borderBottomColor: COLORS.borderGlass
              }}>
                <View>
                  <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>
                    {student.first_name} {student.last_name}
                  </Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 4 }}>
                    {student.mobile}
                  </Text>
                </View>
                <Text style={{ color: COLORS.danger, fontSize: 16, fontWeight: 'bold' }}>
                  ₹{student.pending_amount}
                </Text>
              </View>
            ))
          )}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}
