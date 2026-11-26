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
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const TYPE_CONFIG = {
  Academic: { icon: '📚', color: '#3498db' },
  'Skills Competition': { icon: '🥇', color: '#e67e22' },
  'Community Service': { icon: '🤝', color: '#9b59b6' },
  Leadership: { icon: '👑', color: '#f39c12' },
  Innovation: { icon: '💡', color: '#27ae60' },
  Other: { icon: '🏆', color: '#95a5a6' },
};

const formatDate = (dateStr) => {
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const AchievementsScreen = ({ navigation }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const load = async () => {
    try {
      const res = await api.getAchievements();
      if (Array.isArray(res)) setItems(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load achievements');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Achievement',
      `Remove "${item.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try { await api.deleteAchievement(item.id); load(); }
            catch { Alert.alert('Error', 'Failed to delete'); }
          },
        },
      ]
    );
  };

  // ─────────────────────────────────────────────
  // FILTERS & STATS
  // ─────────────────────────────────────────────
  const filtered = items.filter((a) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'verified') return a.is_verified == 1;
    return a.achievement_type === activeFilter;
  });

  const stats = {
    total: items.length,
    verified: items.filter((a) => a.is_verified == 1).length,
  };

  const uniqueTypes = [...new Set(items.map((a) => a.achievement_type).filter(Boolean))];

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const typeConfig = TYPE_CONFIG[item.achievement_type] || TYPE_CONFIG.Other;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: typeConfig.color + '20' }]}>
            <Text style={styles.iconText}>{typeConfig.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={[styles.cardSubtitle, { color: typeConfig.color }]}>
              {item.issuer || 'N/A'}
            </Text>
          </View>
          {item.is_verified == 1 && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>✓</Text>
            </View>
          )}
        </View>

        <View style={styles.badgesRow}>
          {item.achievement_type && (
            <View style={[styles.typeBadge, { backgroundColor: typeConfig.color + '15' }]}>
              <Text style={[styles.typeBadgeText, { color: typeConfig.color }]}>
                {item.achievement_type}
              </Text>
            </View>
          )}
        </View>

        {item.issue_date && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📅</Text>
            <Text style={styles.infoText}>{formatDate(item.issue_date)}</Text>
          </View>
        )}

        {item.description && (
          <View style={styles.descriptionBox}>
            <Text style={styles.descriptionText}>{item.description}</Text>
          </View>
        )}

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => navigation.navigate('AddEditAchievement', { achievement: item })}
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
            <Text style={styles.statsTitle}>🏆 Achievements Overview</Text>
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
                <Text style={[styles.statValue, { color: '#f39c12' }]}>
                  {stats.total - stats.verified}
                </Text>
                <Text style={styles.statLabel}>Pending</Text>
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
            <TouchableOpacity
              style={[styles.filterChip, activeFilter === 'all' && styles.filterChipActive]}
              onPress={() => setActiveFilter('all')}
            >
              <Text style={[styles.filterChipText, activeFilter === 'all' && styles.filterChipTextActive]}>
                All ({stats.total})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterChip, activeFilter === 'verified' && styles.filterChipActive]}
              onPress={() => setActiveFilter('verified')}
            >
              <Text style={[styles.filterChipText, activeFilter === 'verified' && styles.filterChipTextActive]}>
                ✓ Verified ({stats.verified})
              </Text>
            </TouchableOpacity>
            {uniqueTypes.map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.filterChip, activeFilter === type && styles.filterChipActive]}
                onPress={() => setActiveFilter(type)}
              >
                <Text style={[styles.filterChipText, activeFilter === type && styles.filterChipTextActive]}>
                  {TYPE_CONFIG[type]?.icon || '🏆'} {type}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🏆</Text>
            <Text style={styles.emptyTitle}>No achievements yet</Text>
            <Text style={styles.emptyText}>
              Celebrate your wins — add awards, competitions, and milestones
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
        onPress={() => navigation.navigate('AddEditAchievement')}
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
  },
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

  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  infoIcon: { fontSize: 13, marginRight: 8, width: 18 },
  infoText: { fontSize: 13, color: '#555', flex: 1 },

  descriptionBox: {
    backgroundColor: '#f8f9fa', borderRadius: 8, padding: 10,
    marginTop: 10, borderLeftWidth: 3, borderLeftColor: '#e67e22',
  },
  descriptionText: { fontSize: 12, color: '#555', lineHeight: 18, fontStyle: 'italic' },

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

export default AchievementsScreen;