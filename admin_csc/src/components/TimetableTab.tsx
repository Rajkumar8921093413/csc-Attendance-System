import React, { useState, useMemo } from 'react';
import { Filter, MapPin, UserSquare2 } from 'lucide-react';

interface TimetableTabProps {
  batches: any[];
  staff: any[];
}

const TimetableTab: React.FC<TimetableTabProps> = ({ batches, staff }) => {
  const [selectedTrainer, setSelectedTrainer] = useState<string>('All');
  const [selectedRoom, setSelectedRoom] = useState<string>('All');

  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]; // 7 AM to 9 PM

  // Format hour for display
  const formatHourDisplay = (h: number) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hour12 = h % 12 || 12;
    return `${hour12}:00 ${ampm}`;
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
    let [h, m] = (time || '0:0').split(':').map(Number);
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h + (m || 0) / 60;
  };

  // Filter batches based on selections and status
  const filteredBatches = useMemo(() => {
    return batches.filter(batch => {
      // Show Active and Upcoming batches on the timetable
      if (batch.status !== 'Active' && batch.status !== 'Upcoming') return false;

      if (selectedTrainer !== 'All' && batch.trainer_id?.toString() !== selectedTrainer) {
        return false;
      }
      if (selectedRoom !== 'All' && batch.room_name !== selectedRoom) {
        return false;
      }
      return true;
    });
  }, [batches, selectedTrainer, selectedRoom]);

  // Extract unique rooms from batches
  const uniqueRooms = useMemo(() => {
    const rooms = new Set<string>();
    batches.forEach(b => {
      if (b.room_name) rooms.add(b.room_name);
    });
    return Array.from(rooms).sort();
  }, [batches]);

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
          <h2 className="page-title">Weekly Timetable</h2>
          <p className="page-subtitle">Real-time schedule of all active batches.</p>
        </div>

        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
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
          <div>
            {/* Days Header */}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${DAYS.length}, 1fr)`, gap: '16px', marginBottom: '16px' }}>
              {DAYS.map(day => (
                <div key={day} style={{ textAlign: 'center', fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  {day}
                </div>
              ))}
            </div>

            {/* Timetable Plot Area */}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${DAYS.length}, 1fr)`, gap: '16px', position: 'relative', height: '800px', borderTop: '1px solid var(--border-glass)' }}>
              
              {/* Horizontal Grid Lines */}
              {HOURS.map((h, i) => (
                <div key={h} style={{ position: 'absolute', top: `${(i / 14) * 100}%`, left: 0, right: 0, height: '1px', background: 'var(--border-glass)', zIndex: 0 }}></div>
              ))}

              {/* Day Columns */}
              {DAYS.map((day, dayIndex) => (
                <div key={day} style={{ position: 'relative', borderLeft: '1px dashed rgba(255, 255, 255, 0.05)', borderRight: '1px dashed rgba(255, 255, 255, 0.05)', zIndex: 1 }}>
                  
                  {/* Plot active batches on every day */}
                  {filteredBatches.map(batch => {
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
                          borderTop: batch.status === 'Upcoming' ? `1px dashed ${styleProps.borderColor}` : 'none',
                          borderRight: batch.status === 'Upcoming' ? `1px dashed ${styleProps.borderColor}` : 'none',
                          borderBottom: batch.status === 'Upcoming' ? `1px dashed ${styleProps.borderColor}` : 'none',
                          opacity: batch.status === 'Upcoming' ? 0.7 : 1,
                          borderRadius: '6px',
                          padding: '8px',
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                          backdropFilter: 'blur(8px)',
                          WebkitBackdropFilter: 'blur(8px)',
                          transition: 'transform 0.2s ease',
                          cursor: 'pointer'
                        }}
                        className="hover-lift"
                      >
                        <div style={{ fontSize: '12px', fontWeight: '800', color: styleProps.color, marginBottom: '2px', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          {batch.batch_name}
                          {batch.status === 'Upcoming' && (
                            <span style={{ fontSize: '9px', background: styleProps.borderColor, color: '#fff', padding: '1px 4px', borderRadius: '4px', textTransform: 'uppercase' }}>Upcoming</span>
                          )}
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
      
    </div>
  );
};

export default TimetableTab;
