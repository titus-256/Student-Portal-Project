import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import api from '../api/apiService';

const BookEquipmentScreen = ({ route, navigation }) => {
  const { equipment } = route.params;

  const now = new Date();
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const formatForInput = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const h = String(date.getHours()).padStart(2, '0');
    const min = String(date.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d} ${h}:${min}:00`;
  };

  const [startTime, setStartTime] = useState(formatForInput(tomorrow));
  const [endTime, setEndTime] = useState(
    formatForInput(new Date(tomorrow.getTime() + 2 * 60 * 60 * 1000))
  );
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!startTime || !endTime) {
      Alert.alert('Error', 'Please enter start and end times');
      return;
    }

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      Alert.alert('Error', 'Invalid date format. Use: YYYY-MM-DD HH:MM:SS');
      return;
    }

    if (start >= end) {
      Alert.alert('Error', 'End time must be after start time');
      return;
    }

    if (start < new Date()) {
      Alert.alert('Error', 'Start time cannot be in the past');
      return;
    }

    setLoading(true);
    try {
      const res = await api.bookEquipment({
        equipment_id: equipment.id,
        start_time: startTime,
        end_time: endTime,
        purpose: purpose.trim() || null,
      });

      if (res.success) {
        Alert.alert(
          '✅ Reservation Submitted',
          'Your reservation is pending admin approval. You will be notified once approved.',
          [
            {
              text: 'View My Reservations',
              onPress: () => navigation.replace('MyReservations'),
            },
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        Alert.alert('Error', res.error || 'Failed to book');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Equipment Summary */}
        <View style={styles.equipmentCard}>
          <Text style={styles.equipmentIcon}>{equipment.trade_icon || '🔧'}</Text>
          <Text style={styles.equipmentName}>{equipment.name}</Text>
          {equipment.model && (
            <Text style={styles.equipmentModel}>{equipment.model}</Text>
          )}
          {equipment.location && (
            <Text style={styles.equipmentLocation}>📍 {equipment.location}</Text>
          )}
        </View>

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>📅 Booking Format</Text>
          <Text style={styles.tipText}>
            Use this format: <Text style={styles.codeText}>YYYY-MM-DD HH:MM:SS</Text>
          </Text>
          <Text style={styles.tipText}>
            Example: <Text style={styles.codeText}>2026-10-15 09:00:00</Text>
          </Text>
        </View>

        {/* Start Time */}
        <View style={styles.field}>
          <Text style={styles.label}>Start Date & Time *</Text>
          <TextInput
            style={styles.input}
            placeholder="2026-10-15 09:00:00"
            value={startTime}
            onChangeText={setStartTime}
            autoCapitalize="none"
          />
        </View>

        {/* End Time */}
        <View style={styles.field}>
          <Text style={styles.label}>End Date & Time *</Text>
          <TextInput
            style={styles.input}
            placeholder="2026-10-15 11:00:00"
            value={endTime}
            onChangeText={setEndTime}
            autoCapitalize="none"
          />
        </View>

        {/* Purpose */}
        <View style={styles.field}>
          <Text style={styles.label}>Purpose (optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="What will you use this equipment for?"
            value={purpose}
            onChangeText={setPurpose}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Reservation</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContent: { padding: 20 },
  equipmentCard: {
    backgroundColor: '#3498db',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  equipmentIcon: { fontSize: 40, marginBottom: 8 },
  equipmentName: { fontSize: 18, fontWeight: 'bold', color: '#fff', textAlign: 'center' },
  equipmentModel: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  equipmentLocation: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 4 },
  tipsCard: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f39c12',
  },
  tipsTitle: { fontSize: 14, fontWeight: 'bold', color: '#856404', marginBottom: 8 },
  tipText: { fontSize: 13, color: '#856404', lineHeight: 22 },
  codeText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    backgroundColor: '#fff',
    paddingHorizontal: 4,
  },
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    fontSize: 15,
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  submitButton: {
    backgroundColor: '#27ae60',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelButtonText: { color: '#7f8c8d', fontSize: 15, fontWeight: '600' },
});

export default BookEquipmentScreen;