import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

const STATUS_COLORS = {
  Pending: '#f39c12',
  Reviewing: '#3498db',
  Shortlisted: '#9b59b6',
  Interview: '#e67e22',
  Accepted: '#27ae60',
  Rejected: '#e74c3c',
  Cancelled: '#95a5a6',
};

const MyApplicationsScreen = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.getMyApplications();
      if (Array.isArray(res)) setApplications(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load applications');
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

  const handleWithdraw = (id) => {
    Alert.alert(
      'Withdraw Application',
      'Are you sure you want to withdraw this application?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.withdrawApplication(id);
              load();
            } catch (e) {
              Alert.alert('Error', e.message || 'Failed to withdraw');
            }
          },
        },
      ]
    );
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const renderItem = ({ item }) => {
    const statusColor = STATUS_COLORS[item.status] || '#95a5a6';
    const canWithdraw = item.status === 'Pending' || item.status === 'Reviewing';

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.companyIcon}>
            <Text style={styles.companyIconText}>
              {item.partner_name?.charAt(0) || '?'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.jobTitle} numberOfLines={2}>
              {item.job_title}
            </Text>
            <Text style={styles.companyName}>{item.partner_name}</Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Type:</Text>
          <Text style={styles.infoValue}>{item.employment_type}</Text>
        </View>

        {item.job_location && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Location:</Text>
            <Text style={styles.infoValue}>{item.job_location}</Text>
          </View>
        )}

        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Applied:</Text>
          <Text style={styles.infoValue}>{formatDate(item.created_at)}</Text>
        </View>

        <View style={styles.statusRow}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
            <Text style={styles.statusText}>{item.status}</Text>
          </View>

          {canWithdraw && (
            <TouchableOpacity
              style={styles.withdrawButton}
              onPress={() => handleWithdraw(item.id)}
            >
              <Text style={styles.withdrawText}>Withdraw</Text>
            </TouchableOpacity>
          )}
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
      ) : applications.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>📋</Text>
          <Text style={styles.emptyText}>No applications yet</Text>
          <Text style={styles.emptySubtext}>
            Browse jobs and apply to see them here
          </Text>
        </View>
      ) : (
        <FlatList
          data={applications}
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
  companyIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  companyIconText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  jobTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 2 },
  companyName: { fontSize: 13, color: '#7f8c8d' },
  infoRow: {
    flexDirection: 'row',
    paddingVertical: 4,
  },
  infoLabel: { fontSize: 13, color: '#95a5a6', width: 90 },
  infoValue: { fontSize: 13, color: '#2c3e50', flex: 1, fontWeight: '500' },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  statusBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  withdrawButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#fee',
    borderWidth: 1,
    borderColor: '#e74c3c',
  },
  withdrawText: { color: '#e74c3c', fontSize: 12, fontWeight: '600' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#2c3e50' },
  emptySubtext: { fontSize: 14, color: '#95a5a6', marginTop: 6, textAlign: 'center' },
});

export default MyApplicationsScreen;