import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';

const TimeframeBlock = ({ title, data }: { title: string, data: any }) => {
  if (!data) return null;

  const revenue = data.revenue || { total: 0, collected: 0, pending: 0 };
  const revenueByPackage = data.revenue_by_package || [];
  const admissionsByPackage = data.admissions_by_package || [];

  // Merge package data
  const packageStatsMap = new Map<string, any>();
  
  revenueByPackage.forEach((item: any) => {
    packageStatsMap.set(item.package, {
      package: item.package,
      revenue: item.total || 0,
      collected: item.collected || 0,
      pending: item.pending || 0,
      admissions: 0
    });
  });

  admissionsByPackage.forEach((item: any) => {
    if (packageStatsMap.has(item.package)) {
      packageStatsMap.get(item.package).admissions = item.count;
    } else {
      packageStatsMap.set(item.package, {
        package: item.package,
        revenue: 0,
        collected: 0,
        pending: 0,
        admissions: item.count
      });
    }
  });

  const mergedPackages = Array.from(packageStatsMap.values()).filter((pkg: any) => {
    // For timeframes that have admission tracking, only show packages with > 0 admissions
    if (data.admissions_by_package !== undefined) {
      return pkg.admissions > 0;
    }
    // For 'overall' (which lacks admission data), fallback to financial activity
    return pkg.revenue > 0 || pkg.collected > 0 || pkg.pending > 0;
  });

  return (
    <View style={{ marginBottom: 40 }}>
      <View style={{ borderBottomWidth: 2, borderBottomColor: COLORS.primary, alignSelf: 'flex-start', marginBottom: 16 }}>
        <Text style={[globalStyles.titleText, { fontSize: 22, color: COLORS.primary, marginBottom: 4 }]}>{title}</Text>
      </View>

      {/* Financials Overview */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
        <View style={[globalStyles.glassCard, { flex: 1, marginRight: 6, padding: 12, backgroundColor: 'rgba(139, 92, 246, 0.05)', borderColor: 'rgba(139, 92, 246, 0.2)', marginBottom: 0 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Ionicons name="wallet-outline" size={14} color={COLORS.secondary} style={{ marginRight: 4 }} />
            <Text style={[globalStyles.label, { marginTop: 0, fontSize: 12 }]}>Generated</Text>
          </View>
          <Text style={[globalStyles.valueText, { color: COLORS.secondary, fontSize: 20 }]}>₹{revenue.total || 0}</Text>
        </View>
        
        <View style={[globalStyles.glassCard, { flex: 1, marginHorizontal: 6, padding: 12, backgroundColor: 'rgba(16, 185, 129, 0.05)', borderColor: 'rgba(16, 185, 129, 0.2)', marginBottom: 0 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Ionicons name="checkmark-circle-outline" size={14} color={COLORS.success} style={{ marginRight: 4 }} />
            <Text style={[globalStyles.label, { marginTop: 0, fontSize: 12 }]}>Collected</Text>
          </View>
          <Text style={[globalStyles.valueText, { color: COLORS.success, fontSize: 20 }]}>₹{revenue.collected || 0}</Text>
        </View>

        <View style={[globalStyles.glassCard, { flex: 1, marginLeft: 6, padding: 12, backgroundColor: 'rgba(239, 68, 68, 0.05)', borderColor: 'rgba(239, 68, 68, 0.2)', marginBottom: 0 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Ionicons name="alert-circle-outline" size={14} color={COLORS.danger} style={{ marginRight: 4 }} />
            <Text style={[globalStyles.label, { marginTop: 0, fontSize: 12 }]}>Pending</Text>
          </View>
          <Text style={[globalStyles.valueText, { color: COLORS.danger, fontSize: 20 }]}>₹{revenue.pending || 0}</Text>
        </View>
      </View>

      {/* Package Wise Breakdown */}
      <View style={[globalStyles.glassCard, { padding: 12 }]}>
        <Text style={[globalStyles.titleText, { fontSize: 14, marginBottom: 12 }]}>Package Breakdown</Text>
        
        <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.borderGlass, paddingBottom: 8, marginBottom: 8 }}>
          <Text style={{ flex: 2, color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold' }}>PACKAGE</Text>
          <Text style={{ flex: 1, color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold', textAlign: 'center' }}>ADM</Text>
          <Text style={{ flex: 1.2, color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold', textAlign: 'right' }}>REVENUE</Text>
          <Text style={{ flex: 1.2, color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold', textAlign: 'right' }}>COLLECTED</Text>
          <Text style={{ flex: 1.2, color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold', textAlign: 'right' }}>PENDING</Text>
        </View>

        {mergedPackages.length === 0 ? (
          <Text style={{ color: COLORS.textMuted, textAlign: 'center', paddingVertical: 12 }}>No data available.</Text>
        ) : (
          mergedPackages.map((pkg, index) => {
            const progress = pkg.revenue > 0 ? (pkg.collected / pkg.revenue) * 100 : 0;
            return (
              <View key={index} style={{ 
                flexDirection: 'row', 
                alignItems: 'center', 
                paddingVertical: 10,
                borderBottomWidth: index === mergedPackages.length - 1 ? 0 : 1,
                borderBottomColor: 'rgba(255,255,255,0.05)'
              }}>
                <Text style={{ flex: 2, color: COLORS.text, fontSize: 12, fontWeight: '600' }} numberOfLines={2}>
                  {pkg.package || 'No Package'}
                </Text>
                <View style={{ flex: 1, alignItems: 'center' }}>
                  <View style={{ backgroundColor: 'rgba(139, 92, 246, 0.2)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 }}>
                    <Text style={{ color: COLORS.secondary, fontSize: 11, fontWeight: 'bold' }}>{pkg.admissions}</Text>
                  </View>
                </View>
                <Text style={{ flex: 1.2, color: COLORS.text, fontSize: 11, textAlign: 'right', fontWeight: 'bold' }}>₹{pkg.revenue}</Text>
                <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                  <Text style={{ color: COLORS.success, fontSize: 11, fontWeight: 'bold', marginBottom: 4 }}>₹{pkg.collected}</Text>
                  <View style={{ width: '80%', height: 2, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 1 }}>
                    <View style={{ width: `${Math.min(progress, 100)}%`, height: '100%', backgroundColor: COLORS.success, borderRadius: 1 }} />
                  </View>
                </View>
                <Text style={{ flex: 1.2, color: COLORS.text, fontSize: 11, textAlign: 'right', fontWeight: 'bold' }}>₹{pkg.pending}</Text>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
};

export default function HomeScreen() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    try {
      const response = await apiClient.get('/overview-dashboard');
      setData(response.data);
      setError(null);
    } catch (err: any) {
      console.error('Error fetching dashboard', err);
      setError(err?.response?.data?.message || 'Failed to load dashboard. Please try again.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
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
        <TouchableOpacity style={globalStyles.buttonPrimary} onPress={fetchDashboardData}>
          <Text style={globalStyles.buttonText}>Retry Connection</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const stats = data?.quick_stats || {};

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
        <Text style={[globalStyles.headerText, { fontSize: 28 }]}>Overview</Text>
        <Text style={globalStyles.subHeaderText}>Comprehensive Business Analytics</Text>
      </View>

      <ScrollView 
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        
        {/* Quick Stats - Top Grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 32 }}>
          <View style={[globalStyles.glassCard, { width: '48%', padding: 12, alignItems: 'center', backgroundColor: 'rgba(6, 182, 212, 0.1)', marginBottom: 12 }]}>
            <Text style={[globalStyles.valueText, { color: COLORS.primary, fontSize: 24 }]}>{stats.total_admissions || 0}</Text>
            <Text style={[globalStyles.label, { fontSize: 11 }]}>Total Admissions</Text>
          </View>
          <View style={[globalStyles.glassCard, { width: '48%', padding: 12, alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.1)', marginBottom: 12 }]}>
            <Text style={[globalStyles.valueText, { color: COLORS.success, fontSize: 24 }]}>{stats.active_students || 0}</Text>
            <Text style={[globalStyles.label, { fontSize: 11 }]}>Active Students</Text>
          </View>
          <View style={[globalStyles.glassCard, { width: '48%', padding: 12, alignItems: 'center', backgroundColor: 'rgba(139, 92, 246, 0.1)', marginBottom: 0 }]}>
            <Text style={[globalStyles.valueText, { color: COLORS.secondary, fontSize: 24 }]}>{stats.active_batches || 0}</Text>
            <Text style={[globalStyles.label, { fontSize: 11 }]}>Active Batches</Text>
          </View>
          <View style={[globalStyles.glassCard, { width: '48%', padding: 12, alignItems: 'center', backgroundColor: 'rgba(245, 158, 11, 0.1)', marginBottom: 0 }]}>
            <Text style={[globalStyles.valueText, { color: COLORS.warning, fontSize: 24 }]}>{stats.active_staff || 0}</Text>
            <Text style={[globalStyles.label, { fontSize: 11 }]}>Active Staff</Text>
          </View>
        </View>

        {/* Stacked Timeframes */}
        <TimeframeBlock title="Today" data={data?.today} />
        <TimeframeBlock title="This Week" data={data?.current_week} />
        <TimeframeBlock title="This Month" data={data?.current_month} />
        <TimeframeBlock title="This Year" data={data?.current_year} />
        <TimeframeBlock title="All-Time Overall" data={data?.overall} />

        {/* Month-Wise Performance */}
        {data?.month_wise_performance && data.month_wise_performance.length > 0 && (
          <View style={{ marginBottom: 40 }}>
            <View style={{ borderBottomWidth: 2, borderBottomColor: COLORS.primary, alignSelf: 'flex-start', marginBottom: 16 }}>
              <Text style={[globalStyles.titleText, { fontSize: 22, color: COLORS.primary, marginBottom: 4 }]}>Month-Wise Performance</Text>
            </View>
            
            <View style={[globalStyles.glassCard, { padding: 12 }]}>
              <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.borderGlass, paddingBottom: 8, marginBottom: 8 }}>
                <Text style={{ flex: 1.5, color: COLORS.textMuted, fontSize: 11, fontWeight: 'bold' }}>MONTH</Text>
                <Text style={{ flex: 1, color: COLORS.textMuted, fontSize: 11, fontWeight: 'bold', textAlign: 'center' }}>ADM</Text>
                <Text style={{ flex: 1.5, color: COLORS.textMuted, fontSize: 11, fontWeight: 'bold', textAlign: 'right' }}>GENERATED</Text>
                <Text style={{ flex: 1.5, color: COLORS.textMuted, fontSize: 11, fontWeight: 'bold', textAlign: 'right' }}>COLLECTED</Text>
              </View>

              {data.month_wise_performance.map((item: any, index: number) => {
                // only show months that have had some activity or up to current month
                if (item.adm === 0 && item.generated === 0 && item.collected === 0 && index > new Date().getMonth()) {
                  return null; 
                }
                
                return (
                  <View key={index} style={{ 
                    flexDirection: 'row', 
                    alignItems: 'center', 
                    paddingVertical: 12,
                    borderBottomWidth: index === data.month_wise_performance.length - 1 ? 0 : 1,
                    borderBottomColor: 'rgba(255,255,255,0.05)'
                  }}>
                    <Text style={{ flex: 1.5, color: COLORS.text, fontSize: 13, fontWeight: '600' }}>
                      {item.month}
                    </Text>
                    <View style={{ flex: 1, alignItems: 'center' }}>
                      <View style={{ backgroundColor: 'rgba(139, 92, 246, 0.2)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                        <Text style={{ color: COLORS.secondary, fontSize: 12, fontWeight: 'bold' }}>{item.adm}</Text>
                      </View>
                    </View>
                    <Text style={{ flex: 1.5, color: COLORS.text, fontSize: 12, textAlign: 'right', fontWeight: 'bold' }}>₹{item.generated}</Text>
                    <Text style={{ flex: 1.5, color: COLORS.success, fontSize: 12, textAlign: 'right', fontWeight: 'bold' }}>₹{item.collected}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}
