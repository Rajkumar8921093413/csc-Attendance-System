import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, ScrollView, RefreshControl, ActivityIndicator, TouchableOpacity, StyleSheet, Modal, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../api/apiClient';
import { globalStyles, COLORS } from '../styles/theme';

interface Batch {
  id: number;
  batch_name: string;
  room_name: string | null;
  start_time: string; // e.g. "10:30 AM" or "10:30:00"
  end_time: string;
  start_date: string;
  end_date: string | null;
  status: string;
  trainer_id?: number | null;
  trainer?: {
    id: number;
    name: string;
  };
}

interface Staff {
  id: number;
  name: string;
  shift_time_from?: string;
  shift_time_to?: string;
}

export default function TimetableScreen() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  // Filters
  const [selectedTrainer, setSelectedTrainer] = useState<string>('All');
  const [selectedRoom, setSelectedRoom] = useState<string>('All');
  const [showFilters, setShowFilters] = useState(false);
  
  // Modal
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);

  const fetchTimetableData = async () => {
    try {
      const [batchesRes, staffRes] = await Promise.all([
        apiClient.get('/batches/list'),
        apiClient.get('/staff/list')
      ]);
      setBatches(batchesRes.data);
      setStaffList(staffRes.data);
    } catch (error) {
      console.error('Error fetching timetable', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTimetableData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchTimetableData();
  };

  // Generate an array of 7 days starting from Monday of the current selected week
  const weekDays = useMemo(() => {
    const d = new Date(selectedDate);
    d.setHours(0, 0, 0, 0);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const startOfWeek = new Date(d.setDate(diff));

    return Array.from({ length: 7 }).map((_, i) => {
      const current = new Date(startOfWeek);
      current.setDate(current.getDate() + i);
      return {
        dateObj: current,
        dayName: current.toLocaleDateString('en-US', { weekday: 'short' }),
        dateNum: current.getDate(),
      };
    });
  }, [selectedDate]);

  const uniqueRooms = useMemo(() => {
    const rooms = new Set<string>();
    batches.forEach(b => {
      if (b.room_name) rooms.add(b.room_name);
    });
    return Array.from(rooms).sort();
  }, [batches]);

  const formatTimeDisplay = (timeStr: string) => {
    if (!timeStr) return '';
    if (timeStr.includes('AM') || timeStr.includes('PM')) {
      return timeStr;
    }
    if (timeStr.includes(':')) {
      const parts = timeStr.split(':');
      let h = parseInt(parts[0], 10);
      const m = parts[1];
      const ampm = h >= 12 ? 'PM' : 'AM';
      h = h % 12 || 12;
      return `${h}:${m} ${ampm}`;
    }
    return timeStr;
  };

  const parseTimeStrToDecimal = (timeStr: string): number => {
    if (!timeStr) return 0;
    if (timeStr.includes(':') && !timeStr.includes('AM') && !timeStr.includes('PM')) {
      const parts = timeStr.split(':');
      return parseInt(parts[0], 10) + parseInt(parts[1], 10) / 60;
    }
    const [time, period] = timeStr.split(' ');
    const parts = (time || '0:0').split(':').map(Number);
    let h = parts[0];
    const m = parts[1];
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h + (m || 0) / 60;
  };

  const isBatchActiveOnDate = (batch: Batch, targetDate: Date) => {
    if (batch.status !== 'Active' && batch.status !== 'Upcoming') return false;
    if (!batch.start_date) return true;
    
    const start = new Date(batch.start_date);
    start.setHours(0, 0, 0, 0);
    const end = batch.end_date ? new Date(batch.end_date) : new Date('2099-12-31');
    end.setHours(23, 59, 59, 999);
    
    const target = new Date(targetDate);
    target.setHours(12, 0, 0, 0);

    return target >= start && target <= end;
  };

  const filteredBatches = useMemo(() => {
    const active = batches.filter(batch => {
      if (!isBatchActiveOnDate(batch, selectedDate)) return false;
      if (selectedTrainer !== 'All' && batch.trainer?.id?.toString() !== selectedTrainer && batch.trainer_id?.toString() !== selectedTrainer) return false;
      if (selectedRoom !== 'All' && batch.room_name !== selectedRoom) return false;
      return true;
    });
    return active.sort((a, b) => parseTimeStrToDecimal(a.start_time) - parseTimeStrToDecimal(b.start_time));
  }, [batches, selectedDate, selectedTrainer, selectedRoom]);

  // Staff Availability Calculation
  const staffAvailability = useMemo(() => {
    return staffList.map(stf => {
      let totalShiftHours = 0;
      let hasShift = false;

      if (stf.shift_time_from && stf.shift_time_to) {
        const shiftStart = parseTimeStrToDecimal(stf.shift_time_from);
        let shiftEnd = parseTimeStrToDecimal(stf.shift_time_to);
        if (shiftEnd < shiftStart) shiftEnd += 24; 
        totalShiftHours = shiftEnd - shiftStart;
        hasShift = true;
      }

      let assignedClassHours = 0;
      batches.forEach(b => {
        if ((b.status === 'Active' || b.status === 'Upcoming') && (b.trainer?.id === stf.id || b.trainer_id === stf.id)) {
          if (isBatchActiveOnDate(b, selectedDate)) {
            const bStart = parseTimeStrToDecimal(b.start_time);
            let bEnd = parseTimeStrToDecimal(b.end_time);
            if (bEnd < bStart) bEnd += 24;
            assignedClassHours += (bEnd - bStart);
          }
        }
      });

      let freeTime = 0;
      let status;

      if (hasShift) {
        freeTime = totalShiftHours - assignedClassHours - 1; // 1 hour lunch break
        if (freeTime < 0) {
          status = 'Overloaded';
        } else if (freeTime === 0) {
          status = 'Fully Booked';
        } else {
          status = 'Available';
        }
      } else {
        status = 'No Shift Configured';
      }

      return {
        ...stf,
        totalShiftHours,
        assignedClassHours,
        freeTime,
        status,
        hasShift
      };
    });
  }, [staffList, batches, selectedDate]);


  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: COLORS.background }}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const cardColors = [
    { bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.5)' },
    { bg: 'rgba(167, 139, 250, 0.15)', border: 'rgba(167, 139, 250, 0.5)' },
    { bg: 'rgba(52, 211, 153, 0.15)', border: 'rgba(52, 211, 153, 0.5)' },
    { bg: 'rgba(251, 146, 60, 0.15)', border: 'rgba(251, 146, 60, 0.5)' },
    { bg: 'rgba(244, 114, 182, 0.15)', border: 'rgba(244, 114, 182, 0.5)' }
  ];

  const handlePrevWeek = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 7);
    setSelectedDate(d);
  };

  const handleNextWeek = () => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + 7);
    setSelectedDate(d);
  };

  return (
    <SafeAreaView style={globalStyles.safeArea}>
      <View style={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}>
        <Text style={[globalStyles.headerText, { fontSize: 24 }]}>Timetable</Text>
        <Text style={globalStyles.subHeaderText}>Your active schedule for the week</Text>
      </View>

      {/* Week Navigator & Staff Availability Button */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginBottom: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity onPress={handlePrevWeek} style={styles.navButton}>
            <Ionicons name="chevron-back" size={20} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={{ color: COLORS.text, fontWeight: 'bold', fontSize: 14, marginHorizontal: 8 }}>
            {weekDays[0].dateObj.toLocaleDateString('en-US', { month: 'short' })} {weekDays[0].dateNum} - {weekDays[6].dateObj.toLocaleDateString('en-US', { month: 'short' })} {weekDays[6].dateNum}
          </Text>
          <TouchableOpacity onPress={handleNextWeek} style={styles.navButton}>
            <Ionicons name="chevron-forward" size={20} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.navButton, { backgroundColor: COLORS.primary, borderColor: COLORS.primary }]}
          onPress={() => setShowAvailabilityModal(true)}
        >
          <Ionicons name="people-circle-outline" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Horizontal Day Selector */}
      <View style={{ paddingHorizontal: 16, marginBottom: 16 }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {weekDays.map((day, idx) => {
            const isSelected = day.dateObj.toDateString() === selectedDate.toDateString();
            const isToday = day.dateObj.toDateString() === new Date().toDateString();

            return (
              <TouchableOpacity 
                key={idx}
                onPress={() => setSelectedDate(day.dateObj)}
                style={[
                  styles.dayCard, 
                  isSelected && styles.dayCardSelected,
                  isToday && !isSelected && styles.dayCardToday
                ]}
              >
                <Text style={[styles.dayName, isSelected && styles.textSelected]}>{day.dayName}</Text>
                <Text style={[styles.dateNum, isSelected && styles.textSelected]}>{day.dateNum}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Filters Strip */}
      <View style={{ paddingHorizontal: 16, marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <TouchableOpacity 
            style={[styles.filterButton, showFilters && { borderColor: COLORS.primary }]} 
            onPress={() => setShowFilters(!showFilters)}
          >
            <Ionicons name="options-outline" size={16} color={COLORS.textMuted} style={{ marginRight: 6 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>Filter Schedule</Text>
          </TouchableOpacity>
          {(selectedTrainer !== 'All' || selectedRoom !== 'All') && (
            <TouchableOpacity onPress={() => { setSelectedTrainer('All'); setSelectedRoom('All'); }}>
              <Text style={{ color: COLORS.danger, fontSize: 12, fontWeight: 'bold' }}>Clear Filters</Text>
            </TouchableOpacity>
          )}
        </View>

        {showFilters && (
          <View style={{ marginTop: 12, flexDirection: 'row', gap: 8 }}>
            <View style={styles.filterDropdownWrapper}>
              <Ionicons name="person-outline" size={14} color={COLORS.textMuted} style={styles.filterIcon} />
              {/* Native Picker is best but we can use a custom horizontal scroll for trainers or just simple mapped buttons if list is short. Using a horizontal scroll of chips for simplicity and beauty on mobile */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity onPress={() => setSelectedTrainer('All')} style={[styles.filterChip, selectedTrainer === 'All' && styles.filterChipActive]}>
                  <Text style={[styles.filterChipText, selectedTrainer === 'All' && styles.filterChipTextActive]}>All Trainers</Text>
                </TouchableOpacity>
                {staffList.map(stf => (
                  <TouchableOpacity key={stf.id} onPress={() => setSelectedTrainer(stf.id.toString())} style={[styles.filterChip, selectedTrainer === stf.id.toString() && styles.filterChipActive]}>
                    <Text style={[styles.filterChipText, selectedTrainer === stf.id.toString() && styles.filterChipTextActive]}>{stf.name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        )}
        {showFilters && (
          <View style={{ marginTop: 8, flexDirection: 'row', gap: 8 }}>
            <View style={styles.filterDropdownWrapper}>
              <Ionicons name="location-outline" size={14} color={COLORS.textMuted} style={styles.filterIcon} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <TouchableOpacity onPress={() => setSelectedRoom('All')} style={[styles.filterChip, selectedRoom === 'All' && styles.filterChipActive]}>
                  <Text style={[styles.filterChipText, selectedRoom === 'All' && styles.filterChipTextActive]}>All Rooms</Text>
                </TouchableOpacity>
                {uniqueRooms.map(rm => (
                  <TouchableOpacity key={rm} onPress={() => setSelectedRoom(rm)} style={[styles.filterChip, selectedRoom === rm && styles.filterChipActive]}>
                    <Text style={[styles.filterChipText, selectedRoom === rm && styles.filterChipTextActive]}>{rm}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        )}
      </View>

      {/* Schedule Feed */}
      <ScrollView 
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
      >
        {filteredBatches.length === 0 ? (
          <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 60 }}>
            <Ionicons name="calendar-outline" size={48} color={COLORS.borderGlass} style={{ marginBottom: 16 }} />
            <Text style={{ color: COLORS.textMuted, fontSize: 16 }}>No batches found.</Text>
          </View>
        ) : (
          filteredBatches.map((batch, index) => {
            const colorTheme = cardColors[index % cardColors.length];
            return (
              <View 
                key={batch.id} 
                style={[
                  globalStyles.glassCard, 
                  { 
                    backgroundColor: colorTheme.bg,
                    borderColor: batch.status === 'Upcoming' ? COLORS.borderGlass : colorTheme.border,
                    borderStyle: batch.status === 'Upcoming' ? 'dashed' : 'solid',
                    borderLeftWidth: 4,
                    borderLeftColor: colorTheme.border,
                    marginBottom: 12,
                    padding: 16,
                    opacity: batch.status === 'Upcoming' ? 0.7 : 1
                  }
                ]}
              >
                {/* Time Strip - Increased Brightness */}
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                  <Ionicons name="time-outline" size={16} color="#FFF" style={{ marginRight: 6 }} />
                  <Text style={{ color: '#FFF', fontWeight: 'bold', fontSize: 14 }}>
                    {formatTimeDisplay(batch.start_time)} - {formatTimeDisplay(batch.end_time)}
                  </Text>
                  {batch.status === 'Upcoming' && (
                     <View style={{ marginLeft: 'auto', backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}>
                        <Text style={{ color: '#E2E8F0', fontSize: 10, fontWeight: 'bold' }}>UPCOMING</Text>
                     </View>
                  )}
                </View>

                {/* Batch Name - Pure White for high readability */}
                <Text style={{ color: '#FFF', fontSize: 18, fontWeight: '900', marginBottom: 12 }}>
                  {batch.batch_name}
                </Text>

                {/* Details Footer - Increased Brightness */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="person-circle-outline" size={16} color="#CBD5E1" style={{ marginRight: 4 }} />
                    <Text style={{ color: '#F1F5F9', fontSize: 13, fontWeight: '600' }}>{batch.trainer?.name || 'No Trainer'}</Text>
                  </View>
                  
                  {batch.room_name && (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="location-outline" size={16} color="#CBD5E1" style={{ marginRight: 4 }} />
                      <Text style={{ color: '#F1F5F9', fontSize: 13, fontWeight: '600' }}>{batch.room_name}</Text>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Staff Availability Modal */}
      <Modal
        visible={showAvailabilityModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAvailabilityModal(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.background }}>
          <View style={{ padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.borderGlass, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View>
              <Text style={[globalStyles.headerText, { fontSize: 20, marginBottom: 4 }]}>Staff Availability</Text>
              <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>For {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</Text>
            </View>
            <TouchableOpacity onPress={() => setShowAvailabilityModal(false)} style={{ padding: 8, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 20 }}>
              <Ionicons name="close" size={24} color="#FFF" />
            </TouchableOpacity>
          </View>
          
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            {staffAvailability.map(stf => {
              let statusColor = COLORS.textMuted;
              let statusBg = 'rgba(255,255,255,0.05)';
              if (stf.status === 'Available') {
                statusColor = COLORS.success;
                statusBg = 'rgba(16, 185, 129, 0.1)';
              } else if (stf.status === 'Fully Booked') {
                statusColor = COLORS.warning;
                statusBg = 'rgba(245, 158, 11, 0.1)';
              } else if (stf.status === 'Overloaded') {
                statusColor = COLORS.danger;
                statusBg = 'rgba(239, 68, 68, 0.1)';
              }

              return (
                <View key={stf.id} style={[globalStyles.glassCard, { marginBottom: 12, padding: 16 }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                    <View>
                      <Text style={{ color: '#FFF', fontSize: 16, fontWeight: 'bold' }}>{stf.name}</Text>
                      <Text style={{ color: COLORS.textMuted, fontSize: 12, marginTop: 4 }}>
                        {stf.hasShift ? `${formatTimeDisplay(stf.shift_time_from || '')} - ${formatTimeDisplay(stf.shift_time_to || '')}` : 'No Shift Configured'}
                      </Text>
                    </View>
                    <View style={{ backgroundColor: statusBg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, borderWidth: 1, borderColor: statusColor }}>
                      <Text style={{ color: statusColor, fontSize: 10, fontWeight: 'bold', textTransform: 'uppercase' }}>{stf.status}</Text>
                    </View>
                  </View>

                  {stf.hasShift && (
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: 'rgba(0,0,0,0.2)', padding: 12, borderRadius: 8 }}>
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold' }}>ASSIGNED</Text>
                        <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '900', marginTop: 2 }}>{stf.assignedClassHours.toFixed(1)}h</Text>
                      </View>
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold' }}>LUNCH</Text>
                        <Text style={{ color: '#FFF', fontSize: 14, fontWeight: '900', marginTop: 2 }}>1.0h</Text>
                      </View>
                      <View style={{ alignItems: 'center' }}>
                        <Text style={{ color: COLORS.textMuted, fontSize: 10, fontWeight: 'bold' }}>FREE</Text>
                        <Text style={{ color: statusColor, fontSize: 14, fontWeight: '900', marginTop: 2 }}>{stf.freeTime.toFixed(1)}h</Text>
                      </View>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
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
  dayCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
    width: 65
  },
  dayCardSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayCardToday: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
  },
  dayName: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 4
  },
  dateNum: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: 'bold',
  },
  textSelected: {
    color: '#fff',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.borderGlass,
  },
  filterDropdownWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 16,
    paddingVertical: 4,
    paddingLeft: 12,
    flex: 1
  },
  filterIcon: {
    marginRight: 8
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginRight: 6,
    borderWidth: 1,
    borderColor: 'transparent'
  },
  filterChipActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderColor: COLORS.primary,
  },
  filterChipText: {
    color: COLORS.textMuted,
    fontSize: 11,
    fontWeight: 'bold'
  },
  filterChipTextActive: {
    color: COLORS.primary,
  }
});
