import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';

export default function ExpensesScreen() {
  const navigation = useNavigation();
  const [analytics, setAnalytics] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // Filters
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const [month, setMonth] = useState<number>(currentMonth);
  const [year, setYear] = useState<number>(currentYear);
  const [categoryFilter, setCategoryFilter] = useState<string>('');

  const fetchExpensesData = async () => {
    try {
      const [analyticsRes, expensesRes] = await Promise.all([
        apiClient.get(`/expenses/analytics?month=${month}&year=${year}`),
        apiClient.get(`/expenses?limit=100${categoryFilter ? `&category=${encodeURIComponent(categoryFilter)}` : ''}&from_date=${year}-${String(month).padStart(2, '0')}-01&to_date=${year}-${String(month).padStart(2, '0')}-31`)
      ]);
      
      setAnalytics(analyticsRes.data);
      setExpenses(expensesRes.data.data || []);
    } catch (error) {
      console.error('Error fetching expenses data', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchExpensesData();
  }, [month, year, categoryFilter]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchExpensesData();
  };

  const renderBarChart = () => {
    if (!analytics?.daily_breakdown || analytics.daily_breakdown.length === 0) return null;

    const maxTotal = Math.max(...analytics.daily_breakdown.map((d: any) => d.total));
    const chartHeight = 150;

    return (
      <View style={{ marginTop: 16 }}>
        <Text style={[globalStyles.titleText, { marginBottom: 12 }]}>Day-wise Expenses</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: chartHeight, paddingVertical: 10, paddingHorizontal: 10 }}>
            {analytics.daily_breakdown.map((item: any, index: number) => {
              const day = parseInt(item.date.split('-')[2], 10);
              const height = maxTotal > 0 ? (item.total / maxTotal) * (chartHeight - 40) : 0;
              
              return (
                <View key={index} style={{ alignItems: 'center', marginRight: 12 }}>
                  <Text style={{ color: COLORS.text, fontSize: 10, marginBottom: 4 }}>₹{Math.round(item.total)}</Text>
                  <View style={{ width: 24, height: Math.max(height, 4), backgroundColor: COLORS.primary, borderRadius: 4, opacity: 0.8 }} />
                  <Text style={{ color: COLORS.textMuted, fontSize: 10, marginTop: 4 }}>{day}</Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      </View>
    );
  };

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={[globalStyles.headerText, { marginBottom: 0 }]}>Expenses Management</Text>
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <ScrollView 
          contentContainerStyle={{ padding: 20 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        >
          {/* Filters */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <TouchableOpacity 
                onPress={() => {
                  if (month === 1) {
                    setMonth(12);
                    setYear(y => y - 1);
                  } else {
                    setMonth(m => m - 1);
                  }
                }} 
                style={styles.filterBtn}
              >
                <Ionicons name="chevron-back" size={20} color={COLORS.text} />
              </TouchableOpacity>
              
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: 'bold', marginHorizontal: 12 }}>
                {new Date(year, month - 1).toLocaleString('default', { month: 'short' })} {year}
              </Text>
              
              <TouchableOpacity 
                onPress={() => {
                  if (month === 12) {
                    setMonth(1);
                    setYear(y => y + 1);
                  } else {
                    setMonth(m => m + 1);
                  }
                }} 
                style={styles.filterBtn}
              >
                <Ionicons name="chevron-forward" size={20} color={COLORS.text} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Analytics Cards */}
          <Text style={[globalStyles.titleText, { marginBottom: 12 }]}>Monthly Overview</Text>
          <View style={styles.analyticsGrid}>
            <View style={[globalStyles.glassCard, styles.analyticsCard]}>
              <Ionicons name="cash" size={24} color={COLORS.danger} />
              <Text style={styles.analyticsValue}>₹{analytics?.total_expenses || 0}</Text>
              <Text style={styles.analyticsLabel}>Total Expenses</Text>
            </View>
            <View style={[globalStyles.glassCard, styles.analyticsCard]}>
              <Ionicons name="time" size={24} color={COLORS.warning} />
              <Text style={styles.analyticsValue}>₹{analytics?.pending_bills || 0}</Text>
              <Text style={styles.analyticsLabel}>Pending Bills</Text>
            </View>
            <View style={[globalStyles.glassCard, styles.analyticsCard]}>
              <Ionicons name="pie-chart" size={24} color={COLORS.secondary} />
              <Text style={[styles.analyticsValue, { fontSize: 16 }]} numberOfLines={1}>{analytics?.highest_category || 'N/A'}</Text>
              <Text style={styles.analyticsLabel}>Top Category</Text>
            </View>
            <View style={[globalStyles.glassCard, styles.analyticsCard]}>
              <Ionicons name="calculator" size={24} color={COLORS.primary} />
              <Text style={styles.analyticsValue}>₹{Math.round(analytics?.average_daily || 0)}</Text>
              <Text style={styles.analyticsLabel}>Daily Average</Text>
            </View>
          </View>

          {/* Chart */}
          {renderBarChart()}

          {/* Recent Expenses List */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 24, marginBottom: 12 }}>
            <Text style={globalStyles.titleText}>Expense List</Text>
            {/* Simple Category Filter Toggle - if there is a highest category, we can toggle filtering by it */}
            {analytics?.highest_category && analytics.highest_category !== 'N/A' && (
              <TouchableOpacity 
                onPress={() => setCategoryFilter(categoryFilter === analytics.highest_category ? '' : analytics.highest_category)}
                style={{ 
                  backgroundColor: categoryFilter === analytics.highest_category ? COLORS.primary : 'rgba(255,255,255,0.1)', 
                  paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 
                }}
              >
                <Text style={{ color: COLORS.text, fontSize: 12 }}>{analytics.highest_category}</Text>
              </TouchableOpacity>
            )}
          </View>
          
          <View style={globalStyles.glassCard}>
            {expenses.length === 0 ? (
              <Text style={{ color: COLORS.textMuted }}>No recent expenses found.</Text>
            ) : (
              expenses.map((expense, index) => {
                const dateObj = new Date(expense.expense_date);
                const dateStr = dateObj.toLocaleDateString();
                const isPending = expense.status === 'Pending';

                return (
                  <View key={expense.id} style={{ 
                    flexDirection: 'row', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    paddingVertical: 12,
                    borderBottomWidth: index === expenses.length - 1 ? 0 : 1,
                    borderBottomColor: COLORS.borderGlass
                  }}>
                    <View style={{ flex: 1, paddingRight: 12 }}>
                      <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }} numberOfLines={1}>
                        {expense.category}
                      </Text>
                      {expense.description ? (
                        <Text style={{ color: COLORS.textMuted, fontSize: 13, marginTop: 2, fontStyle: 'italic' }} numberOfLines={2}>
                          {expense.description}
                        </Text>
                      ) : null}
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                        <Text style={{ color: COLORS.textMuted, fontSize: 12, marginRight: 8 }}>
                          {dateStr}
                        </Text>
                        <View style={{ 
                          backgroundColor: isPending ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                          paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4
                        }}>
                          <Text style={{ 
                            color: isPending ? COLORS.warning : COLORS.success, 
                            fontSize: 10, fontWeight: 'bold' 
                          }}>
                            {expense.status}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end', marginLeft: 10 }}>
                      <Text style={{ color: isPending ? COLORS.warning : COLORS.text, fontSize: 16, fontWeight: 'bold' }}>
                        ₹{expense.amount}
                      </Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderGlass,
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  analyticsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  analyticsCard: {
    width: '48%',
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyticsValue: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  analyticsLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
  },
  filterBtn: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
  }
});
