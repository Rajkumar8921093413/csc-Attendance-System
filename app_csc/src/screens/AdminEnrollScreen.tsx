import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Camera, Fingerprint, LogOut, CheckCircle2 } from 'lucide-react-native';

const AdminEnrollScreen = ({ navigation }: any) => {
  const [selectedStudent, setSelectedStudent] = useState('Rajkumar (STU-1001)');
  const [fingerprintEnrolled, setFingerprintEnrolled] = useState(false);
  const [faceEnrolled, setFaceEnrolled] = useState(false);

  const handleCaptureFingerprint = () => {
    // Call SDK / RD Service Intent here
    Alert.alert('Scanning', 'Please place finger on scanner...', [
      { text: 'Done', onPress: () => setFingerprintEnrolled(true) }
    ]);
  };

  const handleCaptureFace = () => {
    // Open Camera Modal to capture face
    Alert.alert('Scanning', 'Capturing Face...', [
      { text: 'Done', onPress: () => setFaceEnrolled(true) }
    ]);
  };

  const handleSave = () => {
    if (!fingerprintEnrolled || !faceEnrolled) {
      Alert.alert('Incomplete', 'Please enroll both Fingerprint and Face.');
      return;
    }
    // Call API /api/biometric/enroll
    Alert.alert('Success', 'Biometric templates saved successfully.', [
      { text: 'OK', onPress: () => navigation.replace('Kiosk') }
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Biometric Enrollment</Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={() => navigation.replace('Kiosk')}>
          <LogOut size={20} color="#fff" />
          <Text style={{color: '#fff', marginLeft: 8}}>Exit Admin</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <Text style={styles.label}>Selected Student</Text>
        <View style={styles.studentBox}>
          <Text style={styles.studentText}>{selectedStudent}</Text>
        </View>

        <View style={styles.enrollmentRow}>
          {/* Fingerprint Box */}
          <TouchableOpacity 
            style={[styles.box, fingerprintEnrolled && styles.boxSuccess]} 
            onPress={handleCaptureFingerprint}
          >
            {fingerprintEnrolled ? (
              <CheckCircle2 size={48} color="#10b981" />
            ) : (
              <Fingerprint size={48} color="#06b6d4" />
            )}
            <Text style={styles.boxText}>
              {fingerprintEnrolled ? 'Fingerprint Added' : 'Add Fingerprint'}
            </Text>
          </TouchableOpacity>

          {/* Face Box */}
          <TouchableOpacity 
            style={[styles.box, faceEnrolled && styles.boxSuccess]} 
            onPress={handleCaptureFace}
          >
            {faceEnrolled ? (
              <CheckCircle2 size={48} color="#10b981" />
            ) : (
              <Camera size={48} color="#a855f7" />
            )}
            <Text style={styles.boxText}>
              {faceEnrolled ? 'Face Added' : 'Add Face'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity 
          style={[styles.saveBtn, (!fingerprintEnrolled || !faceEnrolled) && styles.saveBtnDisabled]} 
          onPress={handleSave}
        >
          <Text style={styles.saveBtnText}>Save to Database</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ef4444',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  content: {
    flex: 1,
    padding: 40,
    alignItems: 'center',
  },
  label: {
    color: '#94a3b8',
    fontSize: 16,
    marginBottom: 8,
    alignSelf: 'flex-start',
    width: '100%',
    maxWidth: 600,
  },
  studentBox: {
    width: '100%',
    maxWidth: 600,
    backgroundColor: '#1e293b',
    padding: 16,
    borderRadius: 8,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  studentText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  enrollmentRow: {
    flexDirection: 'row',
    gap: 40,
    marginBottom: 60,
  },
  box: {
    width: 200,
    height: 200,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  boxSuccess: {
    borderColor: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  boxText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  saveBtn: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 48,
    paddingVertical: 16,
    borderRadius: 12,
  },
  saveBtnDisabled: {
    backgroundColor: '#334155',
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  }
});

export default AdminEnrollScreen;
