import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Fingerprint, ScanFace, X } from 'lucide-react-native';
import { Camera, useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import axios from 'axios';

const KioskScreen = ({ navigation }: any) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showCamera, setShowCamera] = useState(false);
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('front'); // Use front camera
  const cameraRef = React.useRef<Camera>(null);
  const [logs, setLogs] = useState<string[]>([]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleAdminTrigger = () => {
    navigation.navigate('AdminAuth');
  };

  const handleScanFace = async () => {
    if (!hasPermission) {
      const status = await requestPermission();
      if (!status) return;
    }
    setShowCamera(true);
  };

  const captureFaceAndMatch = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'speed',
        });
        
        // Mock matching via API
        const response = await axios.post('http://10.0.2.2:8000/api/biometric/match-face', {
          image: photo.path, // In real app, we convert this to base64 or FormData
        });

        if (response.data.success) {
            setLogs(prev => [`✓ ${response.data.student.first_name} checked in at ${new Date().toLocaleTimeString()}`, ...prev]);
        }
        setShowCamera(false);
      } catch (e) {
        console.error(e);
        setLogs(prev => [`❌ Face scan failed. Try again.`, ...prev]);
        setShowCamera(false);
      }
    }
  };

  return (
    <View style={styles.container}>
      {/* Hidden Admin Trigger - Top Left Corner */}
      <TouchableOpacity 
        style={{ position: 'absolute', top: 0, left: 0, width: 100, height: 100, zIndex: 10 }}
        onPress={handleAdminTrigger} 
      />

      <View style={styles.clockContainer}>
        <Text style={styles.timeText}>
          {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </Text>
        <Text style={styles.dateText}>
          {currentTime.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.actionButton}>
          <Fingerprint size={64} color="#06b6d4" />
          <Text style={styles.buttonText}>Scan Fingerprint</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionButton} onPress={handleScanFace}>
          <ScanFace size={64} color="#a855f7" />
          <Text style={styles.buttonText}>Scan Face</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.logContainer}>
        <Text style={styles.logTitle}>Recent Scans</Text>
        {logs.map((log, index) => (
           <Text key={index} style={styles.logEntry}>{log}</Text>
        ))}
        {logs.length === 0 && <Text style={{color: '#64748b'}}>No recent scans</Text>}
      </View>

      {showCamera && device && (
        <View style={StyleSheet.absoluteFill}>
          <Camera
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={true}
            photo={true}
          />
          <View style={styles.cameraOverlay}>
             <TouchableOpacity style={styles.closeCameraButton} onPress={() => setShowCamera(false)}>
                <X size={32} color="#fff" />
             </TouchableOpacity>
             <TouchableOpacity style={styles.captureButton} onPress={captureFaceAndMatch}>
                <Text style={styles.captureButtonText}>Verify Face</Text>
             </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // Dark theme
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  clockContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  timeText: {
    fontSize: 72,
    fontWeight: 'bold',
    color: '#fff',
  },
  dateText: {
    fontSize: 24,
    color: '#94a3b8',
    marginTop: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 40,
    marginBottom: 60,
  },
  actionButton: {
    width: 240,
    height: 240,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  buttonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
    marginTop: 20,
  },
  logContainer: {
    width: '80%',
    backgroundColor: 'rgba(0,0,0,0.2)',
    padding: 20,
    borderRadius: 16,
  },
  logTitle: {
    color: '#cbd5e1',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  logEntry: {
    color: '#10b981', // Success green
    fontSize: 14,
    marginBottom: 4,
  },
  cameraOverlay: {
    position: 'absolute',
    bottom: 50,
    width: '100%',
    alignItems: 'center',
  },
  captureButton: {
    backgroundColor: '#a855f7',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 30,
  },
  captureButtonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  closeCameraButton: {
    position: 'absolute',
    top: -500, // Roughly top of screen relative to bottom
    right: 30,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 10,
    borderRadius: 20,
  }
});

export default KioskScreen;
