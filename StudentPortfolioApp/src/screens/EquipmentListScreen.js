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
import Icon from 'react-native-vector-icons/Ionicons';
import api from '../api/apiService';

const EquipmentListScreen = ({ navigation }) => {
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.getEquipment();
      if (Array.isArray(res)) setEquipment(res);
    } catch (e) {
      Alert.alert('Error', e.message || 'Failed to load equipment');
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

  React.useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <TouchableOpacity
          onPress={() => navigation.navigate('MyReservations')}
          style={{ marginRight: 15 }}
        >
          <Icon name="calendar-outline" size={22} color="#fff" />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    load();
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

  const getConditionColor = (condition) => {
    const colors = {
      Excellent: '#27ae60',
      Good: '#3498db',
      Fair: '#f39c12',
      Poor: '#e67e22',
      'Needs Repair': '#e74c3c',
    };
    return colors[condition] || '#95a5a6';
  };

  const renderItem = ({ item }) => {
    const isAvailable = item.status === 'Available' && item.active_reservations == 0;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('EquipmentDetail', { equipmentId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.iconContainer}>
            <Text style={styles.iconText}>{item.trade_icon || '🔧'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.equipmentName}>{item.name}</Text>
            {item.model && (
              <Text style={styles.equipmentModel}>{item.model}</Text>
            )}
            {item.trade_name && (
              <Text style={styles.tradeName}>{item.trade_name}</Text>
            )}
          </View>
        </View>

        <View style={styles.tagRow}>
          <View style={[styles.tag, { backgroundColor: getStatusColor(item.status) }]}>
            <Text style={styles.tagText}>{item.status}</Text>
          </View>
          {item.condition && (
            <View style={[styles.tag, { backgroundColor: getConditionColor(item.condition) + '20' }]}>
              <Text style={[styles.tagText, { color: getConditionColor(item.condition) }]}>
                {item.condition}
              </Text>
            </View>
          )}
        </View>

        {item.location && (
          <Text style={styles.locationText}>📍 {item.location}</Text>
        )}

        <View style={styles.cardFooter}>
          {isAvailable ? (
            <Text style={styles.availableText}>✅ Available for booking</Text>
          ) : item.active_reservations > 0 ? (
            <Text style={styles.busyText}>
              ⏰ {item.active_reservations} active reservation(s)
            </Text>
          ) : (
            <Text style={styles.unavailableText}>🚫 Not available</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#3498db" />
        </View>
      ) : equipment.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>🔧</Text>
          <Text style={styles.emptyText}>No equipment available</Text>
          <Text style={styles.emptySubtext}>
            Check back later for available equipment
          </Text>
        </View>
      ) : (
        <FlatList
          data={equipment}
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
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: '#e8f4fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 26 },
  equipmentName: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 2 },
  equipmentModel: { fontSize: 13, color: '#7f8c8d', marginBottom: 2 },
  tradeName: { fontSize: 12, color: '#3498db', fontWeight: '600' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  locationText: { fontSize: 12, color: '#95a5a6', marginBottom: 8 },
  cardFooter: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  availableText: { fontSize: 13, color: '#27ae60', fontWeight: '600' },
  busyText: { fontSize: 13, color: '#e67e22', fontWeight: '600' },
  unavailableText: { fontSize: 13, color: '#95a5a6', fontWeight: '600' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#2c3e50' },
  emptySubtext: { fontSize: 14, color: '#95a5a6', marginTop: 6, textAlign: 'center' },
});

export default EquipmentListScreen;