import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import api from '../api/apiService';

const EquipmentDetailScreen = ({ route, navigation }) => {
  const { equipmentId } = route.params;
  const [equipment, setEquipment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEquipment();
  }, [equipmentId]);

  const loadEquipment = async () => {
    try {
      const res = await api.getEquipmentById(equipmentId);
      if (res && res.id) {
        setEquipment(res);
      } else {
        Alert.alert('Error', 'Equipment not found');
        navigation.goBack();
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to load equipment');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      Available: '#27ae60',
      'In Use': '#e67e22',
      'Under Repair': '#e74c3c',
      Reserved: '#9b59b6',
    };
    return colors[status] || '#95a5a6';
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  if (!equipment) return null;

  const canBook = equipment.status === 'Available';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Text style={styles.iconText}>{equipment.trade_icon || '🔧'}</Text>
          </View>
          <Text style={styles.equipmentName}>{equipment.name}</Text>
          {equipment.model && (
            <Text style={styles.equipmentModel}>{equipment.model}</Text>
          )}
          {equipment.trade_name && (
            <View style={styles.tradeBadge}>
              <Text style={styles.tradeBadgeText}>{equipment.trade_name}</Text>
            </View>
          )}
        </View>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusRow}>
            <Text style={styles.statusLabel}>Status</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(equipment.status) }]}>
              <Text style={styles.statusBadgeText}>{equipment.status}</Text>
            </View>
          </View>
          {equipment.condition && (
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Condition</Text>
              <Text style={styles.statusValue}>{equipment.condition}</Text>
            </View>
          )}
          {equipment.location && (
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Location</Text>
              <Text style={styles.statusValue}>{equipment.location}</Text>
            </View>
          )}
          {equipment.serial_number && (
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Serial No.</Text>
              <Text style={styles.statusValue}>{equipment.serial_number}</Text>
            </View>
          )}
        </View>

        {/* Maintenance Info */}
        {equipment.maintenance_schedule && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🔧 Maintenance Schedule</Text>
            <Text style={styles.sectionText}>{equipment.maintenance_schedule}</Text>
          </View>
        )}

        {/* Availability Info */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>📅 Booking Information</Text>
          <Text style={styles.infoText}>
            • Reservations require admin approval
          </Text>
          <Text style={styles.infoText}>
            • You will be notified once approved
          </Text>
          <Text style={styles.infoText}>
            • Cancel at least 24 hours before start time
          </Text>
          <Text style={styles.infoText}>
            • Return equipment in the same condition
          </Text>
        </View>
      </ScrollView>

      {/* Book Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.bookButton, !canBook && styles.bookButtonDisabled]}
          onPress={() => navigation.navigate('BookEquipment', { equipment })}
          disabled={!canBook}
        >
          <Text style={styles.bookButtonText}>
            {canBook ? 'Book This Equipment' : 'Not Available'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 100 },
  header: {
    backgroundColor: '#fff',
    padding: 24,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 16,
    backgroundColor: '#e8f4fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconText: { fontSize: 40 },
  equipmentName: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center' },
  equipmentModel: { fontSize: 14, color: '#7f8c8d', marginTop: 4 },
  tradeBadge: {
    backgroundColor: '#e8f4fd',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 15,
    marginTop: 10,
  },
  tradeBadgeText: { fontSize: 12, color: '#3498db', fontWeight: '600' },
  statusCard: {
    backgroundColor: '#fff',
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statusLabel: { fontSize: 14, color: '#7f8c8d' },
  statusValue: { fontSize: 14, color: '#2c3e50', fontWeight: '600' },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusBadgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  section: {
    backgroundColor: '#fff',
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50', marginBottom: 10 },
  sectionText: { fontSize: 14, color: '#7f8c8d', lineHeight: 22 },
  infoCard: {
    backgroundColor: '#fff8e1',
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f39c12',
  },
  infoTitle: { fontSize: 14, fontWeight: 'bold', color: '#e67e22', marginBottom: 10 },
  infoText: { fontSize: 13, color: '#7f8c8d', lineHeight: 22 },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  bookButton: {
    backgroundColor: '#27ae60',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  bookButtonDisabled: { backgroundColor: '#95a5a6' },
  bookButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default EquipmentDetailScreen;