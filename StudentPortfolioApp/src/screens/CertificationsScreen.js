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
  ScrollView,
  Linking,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const TYPE_CONFIG = {
  'Trade Test': { icon: '🎖️', color: '#e67e22' },
  Professional: { icon: '💼', color: '#3498db' },
  Industry: { icon: '🏭', color: '#9b59b6' },
  Safety: { icon: '🛡️', color: '#e74c3c' },
  Other: { icon: '📜', color: '#95a5a6' },
};

const isExpired = (expiryDate) => {
  if (!expiryDate) return false;
  return new Date(expiryDate) < new Date();
};

const isExpiringSoon = (expiryDate) => {
  if (!expiryDate) return false;
  const days = (new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24);
  return days >= 0 && days <= 30;
};

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const CertificationsScreen = ({ navigation }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const load = async () => {
    try {
      const res = await api.getCertifications();
      if (Array.isArray(res)) setItems(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load certifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Certification',
      `Remove "${item.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try { await api.deleteCertification(item.id); load(); }
            catch { Alert.alert('Error', 'Failed to delete'); }
          },
        },
      ]
    );
  };

  const openCredential = (url) => {
    if (!url) return;
    const full = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(full).catch(() => Alert.alert('Error', 'Cannot open URL'));
  };

  // ─────────────────────────────────────────────
  // FILTERS & STATS
  // ─────────────────────────────────────────────
  const filtered = items.filter((c) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'verified') return c.is_verified == 1;
    if (activeFilter === 'expired') return isExpired(c.expiry_date);
    if (activeFilter === 'expiring') return isExpiringSoon(c.expiry_date);
    return c.certification_type === activeFilter;
  });

  const stats = {
    total: items.length,
    verified: items.filter((c) => c.is_verified == 1).length,
    expired: items.filter((c) => isExpired(c.expiry_date)).length,
    expiring: items.filter((c) => isExpiringSoon(c.expiry_date)).length,
  };

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const typeConfig = TYPE_CONFIG[item.certification_type] || TYPE_CONFIG.Other;
    const expired = isExpired(item.expiry_date);
    const expiring = isExpiringSoon(item.expiry_date);

    return (
      <View style={[styles.card, expired && styles.cardExpired, expiring && styles.cardExpiring]}>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: typeConfig.color + '20' }]}>
            <Text style={styles.iconText}>{typeConfig.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={[styles.cardSubtitle, { color: typeConfig.color }]}>
              {item.issuer || 'Unknown Issuer'}
            </Text>
          </View>
          {item.is_verified == 1 && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✓</Text>
            </View>
          )}
        </View>

        {/* Status badge */}
        <View style={styles.badgesRow}>
          {item.certification_type && (
            <View style={[styles.typeBadge, { backgroundColor: typeConfig.color + '15' }]}>
              <Text style={[styles.typeBadgeText, { color: typeConfig.color }]}>
                {item.certification_type}
              </Text>
            </View>
          )}
          {expired && (
            <View style={[styles.statusBadge, { backgroundColor: '#e74c3c' }]}>
              <Text style={styles.statusText}>❌ EXPIRED</Text>
            </View>
          )}
          {expiring && !expired && (
            <View style={[styles.statusBadge, { backgroundColor: '#f39c12' }]}>
              <Text style={styles.statusText}>⚠️ EXPIRING SOON</Text>
            </View>
          )}
        </View>

        {/* Dates */}
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>📅</Text>
          <Text style={styles.infoText}>Issued: {formatDate(item.issue_date)}</Text>
        </View>
        {item.expiry_date && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>⏰</Text>
            <Text style={[styles.infoText, expired && { color: '#e74c3c', fontWeight: '600' }]}>
              Expires: {formatDate(item.expiry_date)}
            </Text>
          </View>
        )}

        {/* Credential */}
        {item.credential_id && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🆔</Text>
            <Text style={styles.infoText}>{item.credential_id}</Text>
          </View>
        )}

        {item.credential_url && (
          <TouchableOpacity
            style={styles.verifyLink}
            onPress={() => openCredential(item.credential_url)}
          >
            <Text style={styles.verifyLinkText}>🔗 Verify Credential</Text>
          </TouchableOpacity>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => navigation.navigate('AddEditCertification', { certification: item })}
          >
            <Text style={styles.editText}>✏️ Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={() => handleDelete(item)}
          >
            <Text style={styles.deleteText}>🗑️ Delete</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // ─────────────────────────────────────────────
  // MAIN
  // ─────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {items.length > 0 && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>📜 Certifications Overview</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#27ae60' }]}>{stats.verified}</Text>
                <Text style={styles.statLabel}>Verified</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#f39c12' }]}>{stats.expiring}</Text>
                <Text style={styles.statLabel}>Expiring</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#e74c3c' }]}>{stats.expired}</Text>
                <Text style={styles.statLabel}>Expired</Text>
              </View>
            </View>
          </View>
        )}

        {items.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {[
              { key: 'all', label: 'All', count: stats.total },
              { key: 'verified', label: '✓ Verified', count: stats.verified },
              { key: 'expiring', label: '⚠️ Expiring', count: stats.expiring },
              { key: 'expired', label: '❌ Expired', count: stats.expired },
            ].map((f) => (
              <TouchableOpacity
                key={f.key}
                style={[styles.filterChip, activeFilter === f.key && styles.filterChipActive]}
                onPress={() => setActiveFilter(f.key)}
              >
                <Text style={[styles.filterChipText, activeFilter === f.key && styles.filterChipTextActive]}>
                  {f.label} ({f.count})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📜</Text>
            <Text style={styles.emptyTitle}>No certifications yet</Text>
            <Text style={styles.emptyText}>
              Add your trade tests, professional certifications, and industry credentials
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No results for this filter</Text>
            <TouchableOpacity onPress={() => setActiveFilter('all')}>
              <Text style={styles.clearFilter}>Show all</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filtered}
            renderItem={renderItem}
            keyExtractor={(i) => i.id.toString()}
            contentContainerStyle={styles.listContainer}
            scrollEnabled={false}
          />
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditCertification')}
        activeOpacity={0.8}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </View>
  );
};

// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  statsCard: {
    backgroundColor: '#fff', margin: 15, marginBottom: 10,
    borderRadius: 12, padding: 16, elevation: 2,
  },
  statsTitle: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50', marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  statLabel: { fontSize: 11, color: '#95a5a6', marginTop: 2 },

  filterRow: { paddingHorizontal: 15, paddingBottom: 10, gap: 8 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1, borderColor: '#e0e0e0', marginRight: 8,
  },
  filterChipActive: { backgroundColor: '#3498db', borderColor: '#3498db' },
  filterChipText: { fontSize: 12, color: '#7f8c8d', fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },

  listContainer: { padding: 15, paddingTop: 5, paddingBottom: 100 },

  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 3,
    borderLeftWidth: 3, borderLeftColor: '#e0e0e0',
  },
  cardExpired: { borderLeftColor: '#e74c3c', backgroundColor: '#fff5f5' },
  cardExpiring: { borderLeftColor: '#f39c12' },

  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  iconCircle: {
    width: 50, height: 50, borderRadius: 25,
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  iconText: { fontSize: 24 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  cardSubtitle: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  verifiedBadge: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#27ae60',
    justifyContent: 'center', alignItems: 'center',
  },
  verifiedText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },

  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  typeBadgeText: { fontSize: 11, fontWeight: 'bold' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },

  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  infoIcon: { fontSize: 13, marginRight: 8, width: 18 },
  infoText: { fontSize: 13, color: '#555', flex: 1 },

  verifyLink: {
    marginTop: 8, paddingVertical: 8, paddingHorizontal: 12,
    backgroundColor: '#f0f7ff', borderRadius: 8,
    borderWidth: 1, borderColor: '#3498db',
    alignSelf: 'flex-start',
  },
  verifyLinkText: { color: '#3498db', fontSize: 12, fontWeight: '600' },

  actions: {
    flexDirection: 'row', gap: 8, marginTop: 12,
    paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0',
  },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  editBtn: { backgroundColor: '#f0f7ff' },
  deleteBtn: { backgroundColor: '#fff0f0' },
  editText: { fontSize: 13, color: '#3498db', fontWeight: '600' },
  deleteText: { fontSize: 13, color: '#e74c3c', fontWeight: '600' },

  emptyContainer: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 30 },
  emptyIcon: { fontSize: 60, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#95a5a6', textAlign: 'center', lineHeight: 20 },
  clearFilter: { marginTop: 12, fontSize: 14, color: '#3498db', fontWeight: '600' },

  fab: {
    position: 'absolute', right: 20, bottom: 20,
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#3498db',
    justifyContent: 'center', alignItems: 'center', elevation: 8,
    shadowColor: '#3498db', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8,
  },
  fabIcon: { color: '#fff', fontSize: 32, fontWeight: '300', marginTop: -3 },
});

export default CertificationsScreen;