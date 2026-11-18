import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, StyleSheet, TextInput, Modal, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';

interface StaffAttendance {
  id?: number;
  staff_id: number;
  attendance_date: string;
  status: string;
  in_time?: string;
  out_time?: string;
  method?: string;
}

interface Staff {
  id: number;
  name: string;
  staff_code: string | null;
}

const STATUS_COLORS: Record<string, { bg: string, text: string, code: string }> = {
  'Present': { bg: 'rgba(16, 185, 129, 0.15)', text: COLORS.success, code: 'P' },
  'Absent': { bg: 'rgba(239, 68, 68, 0.15)', text: COLORS.danger, code: 'A' },
  'Late': { bg: 'rgba(245, 158, 11, 0.15)', text: COLORS.warning, code: 'L' },
  'Half-day': { bg: 'rgba(56, 189, 248, 0.15)', text: COLORS.primary, code: 'HD' }
};

export default function StaffAttendanceScreen() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [attendanceData, setAttendanceData] = useState<Record<number, Record<string, StaffAttendance>>>({});
  
  // Modal state
  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);
  const [selectedDateToMark, setSelectedDateToMark] = useState<string | null>(null);

  const monthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
  const todayStr = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}`;

  const fetchSheet = async () => {
    try {
      const res = await apiClient.get('/staff-attendance/sheet', {
        params: { month: monthStr, search }
      });
      setStaffList(res.data.staff || []);
      setAttendanceData(res.data.attendance || {});
    } catch (error) {
      console.error('Error fetching staff attendance sheet', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    const timeoutId = setTimeout(() => {
      fetchSheet();
    }, 400); // debounce search
    return () => clearTimeout(timeoutId);
  }, [monthStr, search]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchSheet();
  };

  const daysInMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const numDays = new Date(year, month + 1, 0).getDate();
    return Array.from({ length: numDays }, (_, i) => {
      const d = new Date(year, month, i + 1);
      return {
        dateObj: d,
        dateStr: `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
        dayNum: i + 1,
        dayName: d.toLocaleDateString('en-US', { weekday: 'short' }),
        isWeekend: d.getDay() === 0 || d.getDay() === 6
      };
    });
  }, [currentDate]);

  const todayTotals = useMemo(() => {
    let p = 0, a = 0, l = 0, hd = 0;
    staffList.forEach(staff => {
      const att = attendanceData[staff.id]?.[todayStr];
      if (att) {
        if (att.status === 'Present') p++;
        else if (att.status === 'Absent') a++;
        else if (att.status === 'Late') l++;
        else if (att.status === 'Half-day') hd++;
      }
    });
    return { p, a, l, hd };
  }, [staffList, attendanceData, todayStr]);

  const handlePrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const markAttendance = async (staffId: number, dateStr: string, status: string) => {
    // Optimistic UI update
    setAttendanceData(prev => {
      const newData = JSON.parse(JSON.stringify(prev)); // Deep clone to guarantee re-render
      if (!newData[staffId]) {
        newData[staffId] = {};
      }
      newData[staffId][dateStr] = { 
        ...newData[staffId][dateStr], 
        staff_id: staffId, 
        attendance_date: dateStr, 
        status 
      };
      return newData;
    });

    try {
      await apiClient.post('/staff-attendance/mark', {
        staff_id: staffId,
        attendance_date: dateStr,
        status,
        method: 'Manual'
      });
      setSelectedDateToMark(null); // Close the inline selector on success
    } catch (error: any) {
      console.error('Failed to mark attendance', error);
      Alert.alert('Error', error?.response?.data?.message || 'Failed to mark attendance');
      fetchSheet(); // Revert
    }
  };

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
        <Text style={[globalStyles.headerText, { fontSize: 24 }]}>Staff Attendance</Text>
        <Text style={globalStyles.subHeaderText}>Monitor and manage staff presence</Text>
      </View>

      {/* Today's Overall Summary */}
      <View style={{ flexDirection: 'row', paddingHorizontal: 16, marginBottom: 16, justifyContent: 'space-between' }}>
        <View style={[globalStyles.glassCard, { flex: 1, marginRight: 4, padding: 8, alignItems: 'center', backgroundColor: 'rgba(16, 185, 129, 0.1)', marginBottom: 0, minHeight: 60 }]}>
          <Text style={{ color: COLORS.success, fontSize: 18, fontWeight: 'bold' }}>{todayTotals.p}</Text>
          <Text style={{ color: COLORS.success, fontSize: 10, fontWeight: '600' }}>Present</Text>
        </View>
        <View style={[globalStyles.glassCard, { flex: 1, marginHorizontal: 4, padding: 8, alignItems: 'center', backgroundColor: 'rgba(239, 68, 68, 0.1)', marginBottom: 0, minHeight: 60 }]}>
          <Text style={{ color: COLORS.danger, fontSize: 18, fontWeight: 'bold' }}>{todayTotals.a}</Text>
          <Text style={{ color: COLORS.danger, fontSize: 10, fontWeight: '600' }}>Absent</Text>
        </View>
        <View style={[globalStyles.glassCard, { flex: 1, marginHorizontal: 4, padding: 8, alignItems: 'center', backgroundColor: 'rgba(245, 158, 11, 0.1)', marginBottom: 0, minHeight: 60 }]}>
          <Text style={{ color: COLORS.warning, fontSize: 18, fontWeight: 'bold' }}>{todayTotals.l}</Text>
          <Text style={{ color: COLORS.warning, fontSize: 10, fontWeight: '600' }}>Late</Text>
        </View>
        <View style={[globalStyles.glassCard, { flex: 1, marginLeft: 4, padding: 8, alignItems: 'center', backgroundColor: 'rgba(56, 189, 248, 0.1)', marginBottom: 0, minHeight: 60 }]}>
          <Text style={{ color: COLORS.primary, fontSize: 18, fontWeight: 'bold' }}>{todayTotals.hd}</Text>
          <Text style={{ color: COLORS.primary, fontSize: 10, fontWeight: '600' }}>Half-Day</Text>
        </View>
      </View>

      {/* Controls */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={handlePrevMonth} style={styles.navButton}>
              <Ionicons name="chevron-back" size={20} color={COLORS.text} />
            </TouchableOpacity>
            <Text style={{ color: COLORS.text, fontWeight: 'bold', fontSize: 16, marginHorizontal: 12 }}>
              {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </Text>
            <TouchableOpacity onPress={handleNextMonth} style={styles.navButton}>
              <Ionicons name="chevron-forward" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={COLORS.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search staff..."
            placeholderTextColor={COLORS.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {/* Staff List Feed */}
      <ScrollView 
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {loading && !refreshing ? (
          <View style={{ paddingVertical: 40, alignItems: 'center' }}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : staffList.length === 0 ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <Ionicons name="people-outline" size={48} color={COLORS.borderGlass} style={{ marginBottom: 16 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 16 }}>No staff found.</Text>
          </View>
        ) : (
          staffList.map((staff) => {
            let totalP = 0, totalA = 0, totalL = 0, totalHD = 0;
            
            // Calculate totals for the month
            daysInMonth.forEach(day => {
              const att = attendanceData[staff.id]?.[day.dateStr];
              if (att) {
                if (att.status === 'Present') totalP++;
                else if (att.status === 'Absent') totalA++;
                else if (att.status === 'Late') totalL++;
                else if (att.status === 'Half-day') totalHD++;
              }
            });

            // Get Today's status (if the selected month is the current month)
            const todayAtt = attendanceData[staff.id]?.[todayStr];
            const todayStatus = todayAtt ? STATUS_COLORS[todayAtt.status] : null;

            return (
              <TouchableOpacity 
                key={staff.id} 
                style={[globalStyles.glassCard, { marginBottom: 12, padding: 16, flexDirection: 'row', alignItems: 'center' }]}
                onPress={() => setSelectedStaff(staff)}
                activeOpacity={0.7}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: '#FFF', fontSize: 18, fontWeight: 'bold' }}>{staff.name}</Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 4 }}>{staff.staff_code || 'No Code'}</Text>
                  
                  {/* Mini Summary Badges */}
                  <View style={{ flexDirection: 'row', marginTop: 12, gap: 8 }}>
                    <View style={styles.miniBadge}>
                      <Text style={{ color: COLORS.success, fontSize: 11, fontWeight: 'bold' }}>P: {totalP}</Text>
                    </View>
                    <View style={styles.miniBadge}>
                      <Text style={{ color: COLORS.danger, fontSize: 11, fontWeight: 'bold' }}>A: {totalA}</Text>
                    </View>
                    <View style={styles.miniBadge}>
                      <Text style={{ color: COLORS.warning, fontSize: 11, fontWeight: 'bold' }}>L: {totalL}</Text>
                    </View>
                    <View style={styles.miniBadge}>
                      <Text style={{ color: COLORS.primary, fontSize: 11, fontWeight: 'bold' }}>HD: {totalHD}</Text>
                    </View>
                  </View>
                </View>

                {/* Today's Status Indicator & Action */}
                <View style={{ alignItems: 'center', borderLeftWidth: 1, borderLeftColor: COLORS.borderGlass, paddingLeft: 16, marginLeft: 16 }}>
                  <Text style={{ color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase', marginBottom: 6 }}>
                    Today
                  </Text>
                  <View style={{
                    width: 44, height: 44, borderRadius: 12,
                    backgroundColor: todayStatus ? todayStatus.bg : 'rgba(255,255,255,0.05)',
                    alignItems: 'center', justifyContent: 'center',
                    borderWidth: 1, borderColor: todayStatus ? todayStatus.text : COLORS.borderGlass
                  }}>
                    <Text style={{ color: todayStatus ? todayStatus.text : COLORS.textMuted, fontSize: 16, fontWeight: '900' }}>
                      {todayStatus ? todayStatus.code : '-'}
                    </Text>
                  </View>
                  <Text style={{ color: COLORS.primary, fontSize: 10, marginTop: 6, fontWeight: '600' }}>Tap to view</Text>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Staff Calendar Modal */}
      <Modal
        visible={!!selectedStaff}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => {
          setSelectedStaff(null);
          setSelectedDateToMark(null);
        }}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
          {selectedStaff && (
            <>
              <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.borderGlass, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View>
                  <Text style={[globalStyles.headerText, { fontSize: 20, marginBottom: 4 }]}>{selectedStaff.name}</Text>
                  <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Attendance for {currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</Text>
                </View>
                <TouchableOpacity 
                  onPress={() => {
                    setSelectedStaff(null);
                    setSelectedDateToMark(null);
                  }} 
                  style={{ padding: 8, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 20 }}
                >
                  <Ionicons name="close" size={24} color="#FFF" />
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={{ padding: 16 }}>
                <Text style={{ color: COLORS.text, fontSize: 14, fontWeight: 'bold', marginBottom: 12 }}>
                  Tap any day to mark/change attendance:
                </Text>

                <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
                  {daysInMonth.map(day => {
                    const att = attendanceData[selectedStaff.id]?.[day.dateStr];
                    const statusConfig = att ? STATUS_COLORS[att.status] : null;
                    const isToday = day.dateStr === todayStr;

                    return (
                      <View key={day.dateStr} style={{ width: '13%', marginBottom: 16, alignItems: 'center' }}>
                        <Text style={{ color: day.isWeekend ? COLORS.danger : COLORS.textMuted, fontSize: 10, fontWeight: 'bold', marginBottom: 4 }}>
                          {day.dayName.charAt(0)}
                        </Text>
                        
                        <TouchableOpacity 
                          onPress={() => setSelectedDateToMark(day.dateStr === selectedDateToMark ? null : day.dateStr)}
                          style={{
                            width: 36, height: 36, borderRadius: 10,
                            backgroundColor: statusConfig ? statusConfig.bg : 'rgba(255,255,255,0.03)',
                            borderWidth: (isToday || day.dateStr === selectedDateToMark) ? 2 : 1,
                            borderColor: day.dateStr === selectedDateToMark ? '#FFF' : (isToday ? COLORS.primary : (statusConfig ? statusConfig.text : COLORS.borderGlass)),
                            alignItems: 'center', justifyContent: 'center'
                          }}
                        >
                          {statusConfig ? (
                            <Text style={{ color: statusConfig.text, fontSize: 12, fontWeight: 'bold' }}>
                              {statusConfig.code}
                            </Text>
                          ) : (
                            <Text style={{ color: isToday ? COLORS.primary : COLORS.textMuted, fontSize: 14, fontWeight: isToday ? 'bold' : 'normal' }}>
                              {day.dayNum}
                            </Text>
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>

                {/* Inline Action Selector */}
                {selectedDateToMark && (
                  <View style={{ marginTop: 24, padding: 16, backgroundColor: 'rgba(56, 189, 248, 0.1)', borderRadius: 16, borderWidth: 1, borderColor: COLORS.primary }}>
                    <Text style={{ color: '#FFF', fontSize: 16, fontWeight: 'bold', marginBottom: 16 }}>
                      Mark for {new Date(selectedDateToMark).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      {Object.entries(STATUS_COLORS).map(([status, config]) => (
                        <TouchableOpacity 
                          key={status}
                          onPress={() => markAttendance(selectedStaff.id, selectedDateToMark, status)}
                          style={{ 
                            flex: 1, 
                            alignItems: 'center', 
                            paddingVertical: 12, 
                            backgroundColor: config.bg, 
                            borderRadius: 12,
                            borderWidth: 1,
                            borderColor: config.text
                          }}
                        >
                          <Text style={{ color: config.text, fontSize: 14, fontWeight: 'bold' }}>{config.code}</Text>
                          <Text style={{ color: config.text, fontSize: 10, marginTop: 4 }}>{status}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {/* Legend in Modal */}
                <View style={{ marginTop: 24, padding: 16, backgroundColor: 'rgba(255,255,255,0.02)', borderRadius: 12, borderWidth: 1, borderColor: COLORS.borderGlass }}>
                  <Text style={{ color: '#FFF', fontSize: 14, fontWeight: 'bold', marginBottom: 12 }}>Legend</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                    {Object.entries(STATUS_COLORS).map(([status, config]) => (
                      <View key={status} style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: config.bg, alignItems: 'center', justifyContent: 'center', marginRight: 6 }}>
                          <Text style={{ color: config.text, fontSize: 9, fontWeight: 'bold' }}>{config.code}</Text>
                        </View>
                        <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>{status}</Text>
                      </View>
                    ))}
                  </View>
                </View>

              </ScrollView>
            </>
          )}
        </SafeAreaView>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  navButton: {
    padding: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderGlass
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    paddingVertical: 12,
    fontSize: 14,
  },
  miniBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  }
});
