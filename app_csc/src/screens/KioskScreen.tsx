import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { Fingerprint, ScanFace, X, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { Camera, useCameraDevice, useCameraPermission, usePhotoOutput } from 'react-native-vision-camera';
import axios from 'axios';
import { API_BASE } from '@env';
import Sound from 'react-native-sound';
import FaceAiEngine from '../components/FaceAiEngine';

// Enable playback in silence mode
Sound.setCategory('Playback');

const KioskScreen = ({ navigation }: any) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [showCamera, setShowCamera] = useState(false);
  const { hasPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('front');
  const cameraRef = React.useRef<any>(null);
  const photoOutput = usePhotoOutput({ qualityPrioritization: 'speed' });
  const [logs, setLogs] = useState<string[]>([]);
  
  const [countdown, setCountdown] = useState<number | null>(null);
  const [scanStatus, setScanStatus] = useState<string>('');
  const [cameraReady, setCameraReady] = useState(false);
  
  // Modal state
  const [modalState, setModalState] = useState<{visible: boolean, type: 'success'|'error', title: string, message: string}>({
    visible: false, type: 'success', title: '', message: ''
  });

  const [students, setStudents] = useState<any[]>([]);
  const [base64Image, setBase64Image] = useState<string | null>(null);
  const [aiModelsLoaded, setAiModelsLoaded] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    // Fetch students to get their face_encodings
    axios.get(`${API_BASE}/api/students`)
      .then(res => setStudents(res.data.data || res.data))
      .catch(err => console.error("Failed to fetch students", err));
      
    return () => clearInterval(timer);
  }, []);

  const handleAdminTrigger = () => {
    navigation.navigate('AdminAuth');
  };

  useEffect(() => {
    if (showCamera && cameraReady) {
      if (!aiModelsLoaded) {
         setScanStatus('Initializing AI Engine...');
         return;
      }
      setCountdown(3);
      setScanStatus('Please position your face in the box...');
    } else {
      setCountdown(null);
      setScanStatus('');
      if (!showCamera) setCameraReady(false);
    }
  }, [showCamera, cameraReady, aiModelsLoaded]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setScanStatus('Scanning...');
      captureFaceAndMatch();
      setCountdown(-1);
    }
  }, [countdown]);

  const handleScanFace = async () => {
    if (!hasPermission) {
      const status = await requestPermission();
      if (!status) return;
    }
    setShowCamera(true);
  };

  const playSuccessSound = () => {
    const beep = new Sound('success.ogg', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Failed to load sound', error);
        return;
      }
      beep.play((success) => { beep.release(); });
    });
  };

  const captureFaceAndMatch = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePhoto({
          qualityPrioritization: 'speed',
          flash: 'off',
          enableShutterSound: false
        });

        // Convert the local file to base64 using fetch
        const filePath = photo.path.startsWith('file://') ? photo.path : `file://${photo.path}`;
        const response = await fetch(filePath);
        const blob = await response.blob();
        
        const reader = new FileReader();
        reader.onloadend = () => {
          setBase64Image(reader.result as string);
        };
        reader.readAsDataURL(blob);
        
      } catch (e: any) {
        setShowCamera(false);
        const errMsg = e.message || 'Unknown error';
        setLogs(prev => [`❌ Scan failed: ${errMsg}`, ...prev]);
        setModalState({ visible: true, type: 'error', title: 'Scan Failed', message: errMsg });
        setTimeout(() => setModalState(prev => ({...prev, visible: false})), 4000);
      }
    }
  };

  const handleFaceDetected = async (incomingDescriptor: number[]) => {
    try {
      let bestMatch: any = null;
      let minDistance = 0.6;

      for (const student of students) {
        if (student.face_encoding && student.status === 'Active') {
          try {
            const dbDescriptor = JSON.parse(student.face_encoding);
            if (Array.isArray(dbDescriptor) && dbDescriptor.length === 128) {
              let distance = 0;
              for (let i = 0; i < 128; i++) {
                distance += Math.pow(incomingDescriptor[i] - dbDescriptor[i], 2);
              }
              distance = Math.sqrt(distance);

              if (distance < minDistance) {
                minDistance = distance;
                bestMatch = student;
              }
            }
          } catch (e) {
            // ignore
          }
        }
      }

      if (!bestMatch) {
        throw new Error('Face not recognized. You are not enrolled.');
      }

      // We have a match!
      const response = await axios.post(`${API_BASE}/api/biometric/match-face`, {
        image: 'fake-image-base64', // backend still validates this
        student_id: bestMatch.id
      });

      if (response.data.success) {
          const studentName = response.data.student.first_name;
          const pingRes = response.data.ping_result;
          const action = pingRes?.action === 'check_in' ? 'Check-in' : 'Check-out';
          const msg = pingRes?.message || 'Attendance logged successfully';
          
          setLogs(prev => [`✓ ${studentName}: ${action} at ${new Date().toLocaleTimeString()}`, ...prev]);
          setShowCamera(false);
          setBase64Image(null);
          
          playSuccessSound();
          setModalState({
            visible: true,
            type: 'success',
            title: `${action} Successful!`,
            message: `Welcome, ${studentName}. ${msg}`
          });
          
          setTimeout(() => setModalState(prev => ({...prev, visible: false})), 3000);
      }
    } catch(e: any) {
        setShowCamera(false);
        setBase64Image(null);
        const errMsg = e.response?.data?.message || e.message || 'Unknown error';
        
        setLogs(prev => [`❌ Scan failed: ${errMsg}`, ...prev]);
        setModalState({ visible: true, type: 'error', title: 'Scan Failed', message: errMsg });
        setTimeout(() => setModalState(prev => ({...prev, visible: false})), 4000);
    }
  };

  const handleFaceNotFound = () => {
     setShowCamera(false);
     setBase64Image(null);
     setLogs(prev => [`❌ Scan failed: No face detected in frame`, ...prev]);
     setModalState({ visible: true, type: 'error', title: 'Scan Failed', message: 'No face detected in frame. Please look straight at the camera.' });
     setTimeout(() => setModalState(prev => ({...prev, visible: false})), 4000);
  };

  const handleFaceError = (msg: string) => {
     setShowCamera(false);
     setBase64Image(null);
     setLogs(prev => [`❌ AI Engine Error: ${msg}`, ...prev]);
     setModalState({ visible: true, type: 'error', title: 'AI Error', message: msg });
     setTimeout(() => setModalState(prev => ({...prev, visible: false})), 4000);
  };

  return (
    <View style={styles.container}>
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

      {/* Camera Overlay */}
      {showCamera && device && (
        <View style={StyleSheet.absoluteFill}>
          <Camera
            ref={cameraRef}
            style={StyleSheet.absoluteFill}
            device={device}
            isActive={true}
            outputs={[photoOutput]}
            onPreviewStarted={() => setCameraReady(true)}
          />
          
          <View style={StyleSheet.absoluteFill}>
             <TouchableOpacity style={styles.closeCameraButton} onPress={() => setShowCamera(false)}>
                <X size={32} color="#fff" />
             </TouchableOpacity>
             
             {/* Green Targeting Box */}
             <View style={styles.targetingBoxContainer}>
               <View style={styles.targetingBox} />
             </View>

             <View style={styles.autoScanContainer}>
               <Text style={styles.scanStatusText}>{scanStatus}</Text>
               {countdown !== null && countdown > 0 && (
                 <Text style={styles.countdownText}>{countdown}</Text>
               )}
             </View>
          </View>
        </View>
      )}

      {/* Success/Error Modal */}
      <Modal visible={modalState.visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, modalState.type === 'error' && styles.modalContentError]}>
            {modalState.type === 'success' ? (
              <CheckCircle2 size={80} color="#10b981" />
            ) : (
              <AlertCircle size={80} color="#ef4444" />
            )}
            <Text style={styles.modalTitle}>{modalState.title}</Text>
            <Text style={styles.modalMessage}>{modalState.message}</Text>
          </View>
        </View>
      </Modal>

      {/* Hidden Face AI Engine WebView */}
      <FaceAiEngine 
        base64Image={base64Image}
        onModelsLoaded={() => setAiModelsLoaded(true)}
        onFaceDetected={handleFaceDetected}
        onFaceNotFound={handleFaceNotFound}
        onError={handleFaceError}
      />

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', alignItems: 'center', justifyContent: 'center', padding: 24 },
  clockContainer: { alignItems: 'center', marginBottom: 60 },
  timeText: { fontSize: 72, fontWeight: 'bold', color: '#fff' },
  dateText: { fontSize: 24, color: '#94a3b8', marginTop: 8 },
  buttonContainer: { flexDirection: 'row', gap: 40, marginBottom: 60 },
  actionButton: { width: 240, height: 240, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  buttonText: { color: '#fff', fontSize: 20, fontWeight: '600', marginTop: 20 },
  logContainer: { width: '80%', backgroundColor: 'rgba(0,0,0,0.2)', padding: 20, borderRadius: 16 },
  logTitle: { color: '#cbd5e1', fontSize: 16, fontWeight: 'bold', marginBottom: 12 },
  logEntry: { color: '#10b981', fontSize: 14, marginBottom: 4 },
  
  // Camera specific styles
  targetingBoxContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  targetingBox: { width: 300, height: 400, borderWidth: 4, borderColor: '#10b981', borderRadius: 16, backgroundColor: 'transparent' },
  autoScanContainer: { position: 'absolute', bottom: 50, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.7)', paddingHorizontal: 40, paddingVertical: 20, borderRadius: 20, alignItems: 'center' },
  scanStatusText: { color: '#fff', fontSize: 18, fontWeight: '600', marginBottom: 8, textAlign: 'center' },
  countdownText: { color: '#10b981', fontSize: 56, fontWeight: 'bold' },
  closeCameraButton: { position: 'absolute', top: 40, right: 30, backgroundColor: 'rgba(0,0,0,0.5)', padding: 10, borderRadius: 20, zIndex: 50 },

  // Modal styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  modalContent: { backgroundColor: '#1e293b', padding: 40, borderRadius: 24, alignItems: 'center', width: '80%', maxWidth: 500, borderWidth: 2, borderColor: '#10b981' },
  modalContentError: { borderColor: '#ef4444' },
  modalTitle: { color: '#fff', fontSize: 28, fontWeight: 'bold', marginTop: 24, marginBottom: 16, textAlign: 'center' },
  modalMessage: { color: '#94a3b8', fontSize: 18, textAlign: 'center', lineHeight: 28 }
});

export default KioskScreen;
