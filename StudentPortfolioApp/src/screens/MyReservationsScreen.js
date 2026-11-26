import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

const STATUS_COLORS = {
  Pending: '#f39c12',
  Approved: '#27ae60',
  Denied: '#e74c3c',
  Completed: '#3498db',
  Cancelled: '#95a5a6',
};

const MyReservationsScreen = () => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.getMyReservations();
      if (Array.isArray(res)) setReservations(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load reservations');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const handleCancel = (id) => {
    Alert.alert(
      'Cancel Reservation',
      'Are you sure you want to cancel this reservation?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.cancelReservation(id);
              load();
            } catch (e) {
              Alert.alert('Error', e.message || 'Failed to cancel');
            }
          },
        },
      ]
    );
  };

  const handleDelete = (id) => {
    Alert.alert(
      'Remove Reservation',
      'Remove this reservation permanently?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteReservation(id);
              load();
            } catch (e) {
              Alert.alert('Error', e.message || 'Failed to remove');
            }
          },
        },
      ]
    );
  };

  const formatDateTime = (str) => {
    if (!str) return 'N/A';
    const d = new Date(str);
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const renderItem = ({ item }) => {
    const statusColor = STATUS_COLORS[item.status] || '#95a5a6';
    const canCancel = item.status === 'Pending';
    const canDelete = item.status === 'Pending' || item.status === 'Cancelled' || item.status === 'Denied';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>
            <Text style={styles.iconText}>{item.trade_icon || '🔧'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.equipmentName}>{item.equipment_name}</Text>
            {item.model && <Text style={styles.equipmentModel}>{item.model}</Text>}
            {item.trade_name && (
              <Text style={styles.tradeName}>{item.trade_name}</Text>
            )}
          </View>
        </View>

        <View style={styles.timeSection}>
          <Text style={styles.timeLabel}>🕐 Start</Text>
          <Text style={styles.timeValue}>{formatDateTime(item.start_time)}</Text>
          <Text style={[styles.timeLabel, { marginTop: 6 }]}>🕐 End</Text>
          <Text style={styles.timeValue}>{formatDateTime(item.end_time)}</Text>
        </View>

        {item.purpose && (
          <View style={styles.purposeSection}>
            <Text style={styles.purposeLabel}>Purpose:</Text>
            <Text style={styles.purposeText}>{item.purpose}</Text>
          </View>
        )}

        <View style={styles.statusRow}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusText}>{item.status}</Text>
          </View>

          <View style={styles.actions}>
            {canCancel && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#e67e22' }]}
                onPress={() => handleCancel(item.id)}
              >
                <Text style={styles.actionText}>Cancel</Text>
              </TouchableOpacity>
            )}
            {canDelete && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: '#e74c3c' }]}
                onPress={() => handleDelete(item.id)}
              >
                <Text style={styles.actionText}>Remove</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#3498db" />
        </View>
      ) : reservations.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>📅</Text>
          <Text style={styles.emptyText}>No reservations yet</Text>
          <Text style={styles.emptySubtext}>
            Browse equipment and make a booking
          </Text>
        </View>
      ) : (
        <FlatList
          data={reservations}
          renderItem={renderItem}
          keyExtractor={(i) => i.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  listContainer: { padding: 15 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  cardHeader: { flexDirection: 'row', marginBottom: 12 },
  iconContainer: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#e8f4fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 24 },
  equipmentName: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 2 },
  equipmentModel: { fontSize: 12, color: '#7f8c8d' },
  tradeName: { fontSize: 12, color: '#3498db', fontWeight: '600', marginTop: 2 },
  timeSection: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  timeLabel: { fontSize: 11, color: '#95a5a6', fontWeight: '600' },
  timeValue: { fontSize: 13, color: '#2c3e50', fontWeight: '500', marginTop: 2 },
  purposeSection: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  purposeLabel: { fontSize: 11, color: '#95a5a6', fontWeight: '600', marginBottom: 4 },
  purposeText: { fontSize: 13, color: '#2c3e50', lineHeight: 18 },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  actions: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#2c3e50' },
  emptySubtext: { fontSize: 14, color: '#95a5a6', marginTop: 6, textAlign: 'center' },
});

export default MyReservationsScreen;