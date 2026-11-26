import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, RefreshControl, Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const TYPES = [
  { key: 'certification', label: '🎓 Certifications' },
  { key: 'achievement', label: '🏆 Achievements' },
];

const FILTERS = [
  { value: '0', label: 'Pending' },
  { value: '1', label: 'Verified' },
  { value: '', label: 'All' },
];

const AdminVerificationsScreen = () => {
  const [type, setType] = useState('certification');
  const [filter, setFilter] = useState('0'); // default: pending
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (t = type, f = filter) => {
    try {
      const res = await api.adminGetVerifications(t, f);
      if (Array.isArray(res)) setItems(res);
      else setItems([]);
    } catch (e) {
      Alert.alert('Error', 'Failed to load');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      setLoading(true);
      load();
    }, [type, filter])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const toggleVerify = async (item) => {
    const newStatus = item.is_verified == 1 ? 0 : 1;
    try {
      const res = await api.adminVerifyItem(type, item.id, newStatus);
      if (res.success) {
        Alert.alert('✅ Success', newStatus === 1 ? 'Verified!' : 'Unverified');
        load();
      } else {
        Alert.alert('Error', res.error);
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    }
  };

  const handleDelete = (item) => {
    Alert.alert('Delete', `Delete "${item.title || item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const r = await api.adminDeleteVerification(type, item.id);
            if (r.success) load();
            else Alert.alert('Error', r.error);
          } catch (e) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }) => {
    const isCert = type === 'certification';
    const title = isCert ? item.name : item.title;
    const subtitle = isCert ? item.issuer : item.issuer;
    const itemType = isCert ? item.certification_type : item.achievement_type;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, item.is_verified == 1 && { backgroundColor: '#e8f5e9' }]}>
            <Text style={styles.iconText}>{isCert ? '📜' : '🏆'}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            <Text style={styles.student}>
              👤 {item.student_name} • {item.student_id}
            </Text>
            {item.issue_date && (
              <Text style={styles.date}>📅 {item.issue_date}</Text>
            )}
          </View>
          {item.is_verified == 1 ? (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✓</Text>
            </View>
          ) : (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingText}>PENDING</Text>
            </View>
          )}
        </View>

        {itemType && (
          <View style={styles.badgeRow}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeText}>{itemType}</Text>
            </View>
          </View>
        )}

        {item.description && (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        {item.credential_url && (
          <Text style={styles.url} numberOfLines={1}>
            🔗 {item.credential_url}
          </Text>
        )}

        <View style={styles.actions}>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: item.is_verified == 1 ? '#f39c12' : '#27ae60' },
            ]}
            onPress={() => toggleVerify(item)}
          >
            <Text style={styles.actionText}>
              {item.is_verified == 1 ? '↺ Unverify' : '✓ Verify'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: '#e74c3c' }]}
            onPress={() => handleDelete(item)}
          >
            <Text style={styles.actionText}>🗑️ Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Type Tabs */}
      <View style={styles.typeTabs}>
        {TYPES.map((t) => (
          <TouchableOpacity
            key={t.key}
            style={[styles.typeTab, type === t.key && styles.typeTabActive]}
            onPress={() => setType(t.key)}
          >
            <Text style={[styles.typeTabText, type === t.key && styles.typeTabTextActive]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Status Filters */}
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value}
            style={[styles.filterChip, filter === f.value && styles.filterChipActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.filterText, filter === f.value && styles.filterTextActive]}>
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#1a1a2e" />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>✅</Text>
          <Text style={styles.emptyText}>Nothing to verify</Text>
          <Text style={styles.emptySubtext}>
            {filter === '0' ? 'All caught up!' : 'Try a different filter'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          renderItem={renderItem}
          keyExtractor={(i) => i.id.toString()}
          contentContainerStyle={styles.listContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  typeTabs: { flexDirection: 'row', padding: 15, paddingBottom: 8, gap: 10 },
  typeTab: {
    flex: 1, padding: 12, borderRadius: 10, backgroundColor: '#fff',
    alignItems: 'center', borderWidth: 2, borderColor: '#e0e0e0',
  },
  typeTabActive: { backgroundColor: '#1a1a2e', borderColor: '#1a1a2e' },
  typeTabText: { fontSize: 13, fontWeight: '600', color: '#7f8c8d' },
  typeTabTextActive: { color: '#fff' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 15, gap: 8, marginBottom: 8 },
  filterChip: {
    paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16,
    backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0',
  },
  filterChipActive: { backgroundColor: '#3498db', borderColor: '#3498db' },
  filterText: { fontSize: 12, color: '#7f8c8d', fontWeight: '600' },
  filterTextActive: { color: '#fff' },
  listContent: { padding: 15, paddingTop: 8 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  iconCircle: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: '#fef5e7',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  iconText: { fontSize: 22 },
  title: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50' },
  subtitle: { fontSize: 12, color: '#3498db', fontWeight: '600', marginTop: 2 },
  student: { fontSize: 11, color: '#7f8c8d', marginTop: 4 },
  date: { fontSize: 11, color: '#95a5a6', marginTop: 2 },
  verifiedBadge: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#27ae60',
    justifyContent: 'center', alignItems: 'center',
  },
  verifiedText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  pendingBadge: {
    backgroundColor: '#f39c12', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8,
  },
  pendingText: { color: '#fff', fontSize: 9, fontWeight: 'bold' },
  badgeRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  typeBadge: {
    backgroundColor: '#ecf0f1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
  },
  typeText: { fontSize: 11, color: '#2c3e50', fontWeight: '600' },
  description: { fontSize: 12, color: '#7f8c8d', fontStyle: 'italic', lineHeight: 16, marginBottom: 6 },
  url: { fontSize: 11, color: '#3498db', marginBottom: 6 },
  actions: {
    flexDirection: 'row', gap: 8, marginTop: 10,
    paddingTop: 10, borderTopWidth: 1, borderTopColor: '#f0f0f0',
  },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  actionText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#2c3e50', fontWeight: '600' },
  emptySubtext: { fontSize: 13, color: '#95a5a6', marginTop: 4 },
});

export default AdminVerificationsScreen;