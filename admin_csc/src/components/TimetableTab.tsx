import React, { useState, useMemo, useEffect } from 'react';
import { Filter, MapPin, UserSquare2, ChevronLeft, ChevronRight } from 'lucide-react';
import App3DIcon from './App3DIcon';
import { batchService } from '../services/batchService';
import { staffService } from '../services/staffService';

interface TimetableTabProps {
  // Props can be empty now as it fetches its own data
}

const TimetableTab: React.FC<TimetableTabProps> = () => {
  const [batches, setBatches] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedTrainer, setSelectedTrainer] = useState<string>('All');
  const [selectedRoom, setSelectedRoom] = useState<string>('All');
  const [showAvailability, setShowAvailability] = useState<boolean>(false);
  const [selectedAvailabilityDay, setSelectedAvailabilityDay] = useState<string>('Monday');

  useEffect(() => {
    const fetchTimetableData = async () => {
      setIsLoading(true);
      try {
        const [batchesData, staffData] = await Promise.all([
          batchService.getBatchesList(),
          staffService.getStaffList()
        ]);
        setBatches(batchesData);
        setStaff(staffData);
      } catch (err) {
        console.error('Failed to load timetable data', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTimetableData();
  }, []);

  const getStartOfWeek = (date: Date) => {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  };
  const [weekStart, setWeekStart] = useState<Date>(getStartOfWeek(new Date()));

  const handlePrevWeek = () => {
    const newDate = new Date(weekStart);
    newDate.setDate(newDate.getDate() - 7);
    setWeekStart(newDate);
  };

  const handleNextWeek = () => {
    const newDate = new Date(weekStart);
    newDate.setDate(newDate.getDate() + 7);
    setWeekStart(newDate);
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const d = new Date(e.target.value);
    if (!isNaN(d.getTime())) {
      setWeekStart(getStartOfWeek(d));
    }
  };

  const weekDaysInfo = useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(weekStart);
      d.setDate(d.getDate() + i);
      return {
        dayName: d.toLocaleDateString('en-US', { weekday: 'long' }),
        dateStr: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullDate: d
      };
    });
  }, [weekStart]);

  const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]; // 7 AM to 9 PM

  const formatHourDisplay = (h: number) => {
    const hours = Math.floor(h);
    const minutes = Math.round((h - hours) * 60);
    const ampm = hours >= 12 && hours < 24 ? 'PM' : 'AM';
    const hour12 = hours % 12 || 12;
    const minsStr = minutes.toString().padStart(2, '0');
    return `${hour12}:${minsStr} ${ampm}`;
  };

  // Convert time string to decimal hour (e.g., "10:30 AM" -> 10.5 or "14:00:00" -> 14.0)
  const parseTimeStrToDecimal = (timeStr: string): number => {
    if (!timeStr) return 0;
    
    // Check if it's 24hr format from backend (e.g. 14:00:00)
    if (timeStr.includes(':') && !timeStr.includes('AM') && !timeStr.includes('PM')) {
      const parts = timeStr.split(':');
      return parseInt(parts[0], 10) + parseInt(parts[1], 10) / 60;
    }

    // Otherwise standard AM/PM (10:00 AM)
    const [time, period] = timeStr.split(' ');
    const parts = (time || '0:0').split(':').map(Number);
    let h = parts[0];
    const m = parts[1];
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h + (m || 0) / 60;
  };

  // Filter batches based on selections and status
  const filteredBatches = useMemo(() => {
    return batches.filter(batch => {
      // Show Active and Upcoming batches on the timetable
      if (batch.status !== 'Active' && batch.status !== 'Upcoming') return false;
      if (selectedTrainer !== 'All' && batch.trainer?.id?.toString() !== selectedTrainer) return false;
      if (selectedRoom !== 'All' && batch.room_name !== selectedRoom) return false;
      return true;
    });
  }, [batches, selectedTrainer, selectedRoom]);

  // Check if a batch is active on a specific date
  const isBatchActiveOnDate = (batch: any, targetDate: Date) => {
    if (!batch.start_date) return true;
    
    const start = new Date(batch.start_date);
    start.setHours(0, 0, 0, 0);
    const end = batch.end_date ? new Date(batch.end_date) : new Date('2099-12-31');
    end.setHours(23, 59, 59, 999);
    
    const target = new Date(targetDate);
    target.setHours(12, 0, 0, 0); // Add 12 hours to avoid timezone issues when checking dates

    return target >= start && target <= end;
  };


  // Extract unique rooms from batches
  const uniqueRooms = useMemo(() => {
    const rooms = new Set<string>();
    batches.forEach(b => {
      if (b.room_name) rooms.add(b.room_name);
    });
    return Array.from(rooms).sort();
  }, [batches]);

  // Calculate Free Time per Staff
  const availabilityTargetDate = useMemo(() => {
    const dayObj = weekDaysInfo.find(d => d.dayName === selectedAvailabilityDay);
    return dayObj ? dayObj.fullDate : weekStart;
  }, [selectedAvailabilityDay, weekDaysInfo, weekStart]);

  const staffAvailability = useMemo(() => {
    return staff.map(stf => {
      let totalShiftHours = 0;
      let hasShift = false;

      if (stf.shift_time_from && stf.shift_time_to) {
        const shiftStart = parseTimeStrToDecimal(stf.shift_time_from);
        let shiftEnd = parseTimeStrToDecimal(stf.shift_time_to);
        if (shiftEnd < shiftStart) shiftEnd += 24; // Handle overnight shift if any
        totalShiftHours = shiftEnd - shiftStart;
        hasShift = true;
      }

      // Calculate total assigned class hours
      let assignedClassHours = 0;
      batches.forEach(b => {
        if ((b.status === 'Active' || b.status === 'Upcoming') && b.trainer_id?.toString() === stf.id?.toString()) {
          if (isBatchActiveOnDate(b, availabilityTargetDate)) {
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
  }, [staff, batches, availabilityTargetDate]);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '64px' }}>
        <div className="pulse-indicator" style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid rgba(56, 189, 248, 0.1)', borderTopColor: 'var(--primary)', animation: 'spin 1s linear infinite' }}></div>
      </div>
    );
  }

  // Helper to calculate top and height percentages for positioning
  const getBlockStyle = (startTime: string, endTime: string) => {
    const startDecimal = parseTimeStrToDecimal(startTime);
    const endDecimal = parseTimeStrToDecimal(endTime);
    
    const startOffset = Math.max(0, startDecimal - 7); // Grid starts at 7 AM
    const duration = endDecimal - startDecimal;
    const totalHours = 14; // 7 AM to 9 PM (14 hours)

    const topPercentage = (startOffset / totalHours) * 100;
    const heightPercentage = (duration / totalHours) * 100;

    // A predefined set of colors for batches to make the grid pop
    const colors = [
      { bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.4)', text: 'var(--primary)' },
      { bg: 'rgba(167, 139, 250, 0.15)', border: 'rgba(167, 139, 250, 0.4)', text: '#a78bfa' },
      { bg: 'rgba(52, 211, 153, 0.15)', border: 'rgba(52, 211, 153, 0.4)', text: '#34d399' },
      { bg: 'rgba(251, 146, 60, 0.15)', border: 'rgba(251, 146, 60, 0.4)', text: '#fb923c' },
      { bg: 'rgba(244, 114, 182, 0.15)', border: 'rgba(244, 114, 182, 0.4)', text: '#f472b6' }
    ];

    // Pick color based on start hour to give variation
    const colorIdx = Math.floor(startDecimal) % colors.length;

    return {
      top: `${topPercentage}%`,
      height: `${heightPercentage}%`,
      background: colors[colorIdx].bg,
      borderColor: colors[colorIdx].border,
      color: colors[colorIdx].text
    };
  };

  return (
    <div className="fade-in" style={{ paddingBottom: '40px', height: '100%', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header & Filters */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
        <div>
          <h2 className="page-title" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span className="royal-icon-badge royal-icon-badge-md" style={{ background: 'var(--primary-muted)' }}>
              <App3DIcon name="calendar" size={28} />
            </span>
            <span>Weekly Timetable</span>
          </h2>
          <p className="page-subtitle">Real-time schedule of all active batches.</p>
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          {/* Week Navigation */}
          <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', overflow: 'hidden' }}>
            <button onClick={handlePrevWeek} style={{ background: 'transparent', border: 'none', borderRight: '1px solid var(--border-glass)', padding: '10px', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              <ChevronLeft size={16} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', padding: '0 12px', gap: '8px', cursor: 'pointer', position: 'relative' }}>
              <App3DIcon name="calendar" size={17} />
              <span style={{ fontSize: '13px', fontWeight: '600', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                {weekDaysInfo[0].dateStr} - {weekDaysInfo[6].dateStr}
              </span>
              <input 
                type="date" 
                onChange={handleDateChange} 
                style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
                title="Select Date"
              />
            </div>
            <button onClick={handleNextWeek} style={{ background: 'transparent', border: 'none', borderLeft: '1px solid var(--border-glass)', padding: '10px', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
              <ChevronRight size={16} />
            </button>
          </div>

          <button 
            onClick={() => setShowAvailability(!showAvailability)}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', 
              background: showAvailability ? 'var(--primary)' : 'var(--bg-card)', 
              border: showAvailability ? '1px solid var(--primary)' : '1px solid var(--border-glass)', 
              borderRadius: '12px', padding: '8px 16px', color: showAvailability ? 'var(--btn-primary-text)' : 'var(--text-primary)', cursor: 'pointer',
              fontWeight: '600', transition: 'all 0.2s', fontSize: '13px'
            }}
            className="hover-lift"
          >
            <UserSquare2 size={16} />
            Staff Availability
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '6px 12px' }}>
            <Filter size={16} className="text-muted" />
            <select 
              className="glass-input" 
              style={{ background: 'transparent', border: 'none', padding: 0, height: 'auto', fontSize: '14px', width: '140px' }}
              value={selectedTrainer}
              onChange={e => setSelectedTrainer(e.target.value)}
            >
              <option value="All">All Trainers</option>
              {staff.map(s => (
                <option key={s.id} value={s.id.toString()}>{s.name}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'var(--bg-main)', border: '1px solid var(--border-glass)', borderRadius: '12px', padding: '6px 12px' }}>
            <MapPin size={16} className="text-muted" />
            <select 
              className="glass-input" 
              style={{ background: 'transparent', border: 'none', padding: 0, height: 'auto', fontSize: '14px', width: '140px' }}
              value={selectedRoom}
              onChange={e => setSelectedRoom(e.target.value)}
            >
              <option value="All">All Rooms</option>
              {uniqueRooms.map((room, idx) => (
                <option key={idx} value={room}>{room}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Grid Container */}
      <div className="glass-panel" style={{ flex: 1, overflow: 'auto', padding: '24px' }}>
        <div style={{ minWidth: '900px', display: 'grid', gridTemplateColumns: '60px 1fr', gap: '16px' }}>
          
          {/* Y-Axis: Time Labels */}
          <div style={{ position: 'relative', marginTop: '40px' }}>
            {HOURS.map((h, i) => (
              <div key={h} style={{ position: 'absolute', top: `${(i / 14) * 100}%`, left: 0, width: '100%', transform: 'translateY(-50%)', fontSize: '12px', color: 'var(--text-muted)', fontWeight: '600', textAlign: 'right', paddingRight: '8px' }}>
                {formatHourDisplay(h)}
              </div>
            ))}
          </div>

          {/* X-Axis: Days Columns */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            {/* Days Header */}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, 1fr)`, gap: '16px', marginBottom: '16px' }}>
              {weekDaysInfo.map((dayInfo, idx) => {
                const isToday = new Date().toDateString() === dayInfo.fullDate.toDateString();
                return (
                  <div key={idx} style={{ 
                    textAlign: 'center', background: isToday ? 'var(--primary-muted)' : 'var(--bg-main)', 
                    padding: '8px 0', borderRadius: '12px', border: isToday ? '1px solid var(--primary)' : '1px solid var(--border-glass)'
                  }}>
                    <div style={{ fontSize: '11px', fontWeight: '600', color: isToday ? 'var(--primary)' : 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      {dayInfo.dayName}
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: '700', color: isToday ? 'var(--primary)' : 'var(--text-primary)' }}>
                      {dayInfo.dateStr}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Timetable Plot Area */}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(7, 1fr)`, gap: '16px', position: 'relative', minHeight: '500px', height: 'calc(100vh - 380px)', borderTop: '1px solid var(--border-glass)' }}>
              
              {/* Horizontal Grid Lines */}
              {HOURS.map((h, i) => (
                <div key={h} style={{ position: 'absolute', top: `${(i / 14) * 100}%`, left: 0, right: 0, height: '1px', background: 'var(--border-subtle)', borderBottom: '1px dashed var(--border-subtle)', zIndex: 0 }}></div>
              ))}

              {/* Day Columns */}
              {weekDaysInfo.map((dayInfo, dayIndex) => (
                <div key={dayIndex} style={{ position: 'relative', borderLeft: '1px dashed var(--border-subtle)', borderRight: '1px dashed var(--border-subtle)', zIndex: 1, background: new Date().toDateString() === dayInfo.fullDate.toDateString() ? 'var(--primary-muted)' : 'transparent' }}>
                  
                  {/* Plot active batches on every day only if they are scheduled for that date */}
                  {filteredBatches.filter(batch => isBatchActiveOnDate(batch, dayInfo.fullDate)).map(batch => {
                    const styleProps = getBlockStyle(batch.start_time, batch.end_time);
                    
                    return (
                      <div 
                        key={`${batch.id}-${dayIndex}`}
                        style={{
                          position: 'absolute',
                          left: '4px',
                          right: '4px',
                          top: styleProps.top,
                          height: styleProps.height,
                          background: styleProps.background,
                          borderLeft: `4px solid ${styleProps.borderColor}`,
                          borderTop: batch.status === 'Upcoming' ? `1px dashed ${styleProps.borderColor}` : '1px solid rgba(255,255,255,0.05)',
                          borderRight: batch.status === 'Upcoming' ? `1px dashed ${styleProps.borderColor}` : '1px solid rgba(255,255,255,0.05)',
                          borderBottom: batch.status === 'Upcoming' ? `1px dashed ${styleProps.borderColor}` : '1px solid rgba(255,255,255,0.05)',
                          opacity: batch.status === 'Upcoming' ? 0.7 : 1,
                          borderRadius: '8px',
                          padding: '4px 8px',
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden',
                          backdropFilter: 'blur(12px)',
                          WebkitBackdropFilter: 'blur(12px)',
                          cursor: 'pointer'
                        }}
                        className="timetable-card"
                      >
                        {batch.status === 'Upcoming' && (
                          <div className="timetable-card-badge" style={{ background: styleProps.borderColor }}></div>
                        )}
                        <div style={{ fontSize: '11px', fontWeight: '800', color: styleProps.color, marginBottom: '1px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          {batch.batch_name}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: 'auto', whiteSpace: 'nowrap' }}>
                          <UserSquare2 size={10} />
                          {batch.trainer?.name || 'N/A'}
                        </div>
                        {batch.room_name && (
                          <div style={{ fontSize: '10px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px', whiteSpace: 'nowrap' }}>
                            <MapPin size={10} />
                            {batch.room_name}
                          </div>
                        )}
                      </div>
                    );
                  })}

                </div>
              ))}
            </div>

          </div>
        </div>
      </div>
      
      {/* Staff Availability Summary Modal (Inline Floating) */}
      {showAvailability && (
        <div style={{ 
          position: 'absolute', top: '120px', right: '40px', width: '850px', maxWidth: '90%', 
          maxHeight: 'calc(100vh - 160px)', overflowY: 'auto',
          background: 'var(--bg-modal)', backdropFilter: 'blur(32px)', WebkitBackdropFilter: 'blur(32px)',
          borderRadius: '24px', border: '1px solid var(--border-glass)', 
          boxShadow: 'var(--shadow-lg)', zIndex: 100, padding: '24px'
        }} className="fade-in">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <h3 className="section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <UserSquare2 size={24} className="text-primary" />
                Staff Availability Summary
              </h3>
              <select 
                className="glass-input" 
                style={{ padding: '6px 12px', borderRadius: '8px', minWidth: '140px' }}
                value={selectedAvailabilityDay}
                onChange={(e) => setSelectedAvailabilityDay(e.target.value)}
              >
                {weekDaysInfo.map(dayInfo => (
                  <option key={dayInfo.dayName} value={dayInfo.dayName}>
                    {dayInfo.dayName} ({dayInfo.dateStr})
                  </option>
                ))}
              </select>
            </div>
            <button onClick={() => setShowAvailability(false)} style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '4px' }}>
              ✕
            </button>
          </div>
          <div className="glass-panel" style={{ overflowX: 'auto', border: '1px solid var(--border-glass)', background: 'var(--bg-card)' }}>
            <table className="glass-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--bg-main)', borderBottom: '1px solid var(--border-glass)' }}>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Staff Name</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Shift Timings</th>
                  <th style={{ padding: '16px', textAlign: 'center', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Total (Hrs)</th>
                  <th style={{ padding: '16px', textAlign: 'center', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Assigned (Hrs)</th>
                  <th style={{ padding: '16px', textAlign: 'center', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Lunch Break</th>
                  <th style={{ padding: '16px', textAlign: 'center', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Free (Hrs)</th>
                  <th style={{ padding: '16px', textAlign: 'left', fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-secondary)', letterSpacing: '0.5px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {staffAvailability.map((stf: any) => (
                  <tr key={stf.id} style={{ borderBottom: '1px solid var(--border-subtle)' }} className="hover-highlight">
                    <td style={{ padding: '16px', color: 'var(--text-primary)', fontWeight: '600' }}>
                      {stf.name}
                      <div style={{ fontSize: '9px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        API Data: [{stf.shift_time_from === '' ? 'EMPTY' : stf.shift_time_from}]
                      </div>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--text-secondary)' }}>
                      {stf.hasShift ? `${formatHourDisplay(parseTimeStrToDecimal(stf.shift_time_from))} - ${formatHourDisplay(parseTimeStrToDecimal(stf.shift_time_to))}` : 'Not Set'}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center', color: 'var(--text-primary)' }}>
                      {stf.hasShift ? stf.totalShiftHours.toFixed(1) : '-'}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center', color: 'var(--secondary)' }}>
                      {stf.assignedClassHours.toFixed(1)}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>
                      {stf.hasShift ? '1.0' : '-'}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'center', fontWeight: '800', fontSize: '15px', color: stf.freeTime > 0 ? 'var(--success)' : (stf.freeTime < 0 ? 'var(--danger)' : 'var(--text-muted)') }}>
                      {stf.hasShift ? stf.freeTime.toFixed(1) : '-'}
                    </td>
                    <td style={{ padding: '16px' }}>
                      {stf.status === 'Available' && <span className="menu-badge-green" style={{ display: 'inline-block' }}>{stf.status}</span>}
                      {stf.status === 'Fully Booked' && <span className="menu-badge" style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.2)', display: 'inline-block' }}>{stf.status}</span>}
                      {stf.status === 'Overloaded' && <span className="menu-badge-red" style={{ display: 'inline-block' }}>{stf.status}</span>}
                      {stf.status === 'No Shift Configured' && <span className="menu-badge" style={{ background: 'var(--bg-main)', color: 'var(--text-secondary)', border: '1px solid var(--border-glass)', display: 'inline-block' }}>{stf.status}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default TimetableTab;
