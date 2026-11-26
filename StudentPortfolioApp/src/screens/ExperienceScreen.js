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
  Internship: { icon: '🎓', color: '#3498db' },
  Attachment: { icon: '📎', color: '#9b59b6' },
  'Part-time': { icon: '🕐', color: '#f39c12' },
  'Full-time': { icon: '💼', color: '#27ae60' },
  Apprenticeship: { icon: '👨‍🏭', color: '#e67e22' },
};

const formatDate = (dateStr, isCurrent) => {
  if (isCurrent) return 'Present';
  if (!dateStr) return 'N/A';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'N/A';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
};

const getDuration = (start, end, current) => {
  if (!start) return '';
  const s = new Date(start);
  const e = current || !end ? new Date() : new Date(end);
  const months = (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth());
  if (months < 1) return 'New';
  if (months < 12) return `${months} mo`;
  const yrs = (months / 12).toFixed(1);
  return `${yrs} yr`;
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const ExperienceScreen = ({ navigation }) => {
  const [experience, setExperience] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const loadExperience = async () => {
    try {
      const response = await api.getExperience();
      if (Array.isArray(response)) {
        const sorted = response.sort((a, b) => {
          if (a.current == 1 && b.current != 1) return -1;
          if (a.current != 1 && b.current == 1) return 1;
          return new Date(b.start_date || 0) - new Date(a.start_date || 0);
        });
        setExperience(sorted);
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to load experience');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(React.useCallback(() => { loadExperience(); }, []));

  const onRefresh = () => { setRefreshing(true); loadExperience(); };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Experience',
      `Remove "${item.position}" at ${item.company}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteExperience(item.id);
              loadExperience();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete');
            }
          },
        },
      ]
    );
  };

  // ─────────────────────────────────────────────
  // FILTERS & STATS
  // ─────────────────────────────────────────────
  const filtered = experience.filter((e) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'current') return e.current == 1;
    return e.employment_type === activeFilter;
  });

  const stats = {
    total: experience.length,
    current: experience.filter((e) => e.current == 1).length,
    completed: experience.filter((e) => e.current != 1).length,
  };

  const uniqueTypes = [...new Set(experience.map((e) => e.employment_type).filter(Boolean))];

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const isCurrent = item.current == 1;
    const duration = getDuration(item.start_date, item.end_date, isCurrent);
    const typeConfig = TYPE_CONFIG[item.employment_type] || { icon: '💼', color: '#7f8c8d' };

    return (
      <View style={[styles.card, isCurrent && styles.cardCurrent]}>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: typeConfig.color + '20' }]}>
            <Text style={styles.iconText}>{typeConfig.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.position}>{item.position}</Text>
            <Text style={[styles.company, { color: typeConfig.color }]}>{item.company}</Text>
          </View>
          {isCurrent && (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>ACTIVE</Text>
            </View>
          )}
        </View>

        {/* Badges */}
        <View style={styles.badgesRow}>
          {item.employment_type && (
            <View style={[styles.typeBadge, { backgroundColor: typeConfig.color + '15' }]}>
              <Text style={[styles.typeBadgeText, { color: typeConfig.color }]}>
                {item.employment_type}
              </Text>
            </View>
          )}
          {item.industry_sector && (
            <View style={styles.sectorBadge}>
              <Text style={styles.sectorBadgeText}>🏢 {item.industry_sector}</Text>
            </View>
          )}
        </View>

        {/* Info rows */}
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>📅</Text>
          <Text style={styles.infoText}>
            {formatDate(item.start_date)} – {isCurrent ? 'Present' : formatDate(item.end_date)}
          </Text>
          {duration && (
            <View style={styles.durationBadge}>
              <Text style={styles.durationText}>⏱️ {duration}</Text>
            </View>
          )}
        </View>

        {item.location && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📍</Text>
            <Text style={styles.infoText}>{item.location}</Text>
          </View>
        )}

        {item.supervisor_name && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>👨‍🏫</Text>
            <Text style={styles.infoText}>
              {item.supervisor_name}
              {item.supervisor_contact ? ` · ${item.supervisor_contact}` : ''}
            </Text>
          </View>
        )}

        {item.description && (
          <View style={styles.descriptionBox}>
            <Text style={styles.descriptionText}>{item.description}</Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => navigation.navigate('AddEditExperience', { experience: item })}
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
        {/* Stats */}
        {experience.length > 0 && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>💼 Work History Overview</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#27ae60' }]}>{stats.current}</Text>
                <Text style={styles.statLabel}>Current</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#95a5a6' }]}>{stats.completed}</Text>
                <Text style={styles.statLabel}>Past</Text>
              </View>
            </View>
          </View>
        )}

        {/* Filters */}
        {experience.length > 0 && (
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
              style={[styles.filterChip, activeFilter === 'current' && styles.filterChipActive]}
              onPress={() => setActiveFilter('current')}
            >
              <Text style={[styles.filterChipText, activeFilter === 'current' && styles.filterChipTextActive]}>
                ✅ Current ({stats.current})
              </Text>
            </TouchableOpacity>
            {uniqueTypes.map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.filterChip, activeFilter === type && styles.filterChipActive]}
                onPress={() => setActiveFilter(type)}
              >
                <Text style={[styles.filterChipText, activeFilter === type && styles.filterChipTextActive]}>
                  {TYPE_CONFIG[type]?.icon || '💼'} {type}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* List */}
        {experience.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>💼</Text>
            <Text style={styles.emptyTitle}>No work experience yet</Text>
            <Text style={styles.emptyText}>
              Add your internships, attachments, or jobs to showcase your practical skills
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
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContainer}
            scrollEnabled={false}
          />
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddEditExperience')}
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

  // Stats
  statsCard: {
    backgroundColor: '#fff', margin: 15, marginBottom: 10,
    borderRadius: 12, padding: 16, elevation: 2,
  },
  statsTitle: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50', marginBottom: 12 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  statLabel: { fontSize: 11, color: '#95a5a6', marginTop: 2 },

  // Filters
  filterRow: { paddingHorizontal: 15, paddingBottom: 10, gap: 8 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1, borderColor: '#e0e0e0', marginRight: 8,
  },
  filterChipActive: { backgroundColor: '#3498db', borderColor: '#3498db' },
  filterChipText: { fontSize: 12, color: '#7f8c8d', fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },

  // List
  listContainer: { padding: 15, paddingTop: 5, paddingBottom: 100 },

  // Card
  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 3,
    borderLeftWidth: 3, borderLeftColor: '#e0e0e0',
  },
  cardCurrent: { borderLeftColor: '#27ae60', backgroundColor: '#f8fffa' },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  iconCircle: {
    width: 50, height: 50, borderRadius: 25,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 24 },
  position: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  company: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  currentBadge: {
    backgroundColor: '#27ae60', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8,
  },
  currentBadgeText: { color: '#fff', fontSize: 9, fontWeight: 'bold', letterSpacing: 0.5 },

  // Badges
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  typeBadgeText: { fontSize: 11, fontWeight: 'bold' },
  sectorBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, backgroundColor: '#f0f0f0' },
  sectorBadgeText: { fontSize: 11, color: '#666', fontWeight: '600' },

  // Info rows
  infoRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  infoIcon: { fontSize: 13, marginRight: 8, width: 18 },
  infoText: { fontSize: 13, color: '#555', flex: 1 },
  durationBadge: {
    backgroundColor: '#e8f4fd', paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 8, marginLeft: 6,
  },
  durationText: { fontSize: 10, color: '#2980b9', fontWeight: '600' },

  descriptionBox: {
    backgroundColor: '#f8f9fa', borderRadius: 8, padding: 10,
    marginTop: 10, borderLeftWidth: 3, borderLeftColor: '#3498db',
  },
  descriptionText: { fontSize: 12, color: '#555', lineHeight: 18, fontStyle: 'italic' },

  // Actions
  actions: {
    flexDirection: 'row', gap: 8, marginTop: 12,
    paddingTop: 12, borderTopWidth: 1, borderTopColor: '#f0f0f0',
  },
  actionBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  editBtn: { backgroundColor: '#f0f7ff' },
  deleteBtn: { backgroundColor: '#fff0f0' },
  editText: { fontSize: 13, color: '#3498db', fontWeight: '600' },
  deleteText: { fontSize: 13, color: '#e74c3c', fontWeight: '600' },

  // Empty
  emptyContainer: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 30 },
  emptyIcon: { fontSize: 60, marginBottom: 16 },
  emptyTitle: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#95a5a6', textAlign: 'center', lineHeight: 20 },
  clearFilter: { marginTop: 12, fontSize: 14, color: '#3498db', fontWeight: '600' },

  // FAB
  fab: {
    position: 'absolute', right: 20, bottom: 20,
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#3498db',
    justifyContent: 'center', alignItems: 'center', elevation: 8,
    shadowColor: '#3498db', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8,
  },
  fabIcon: { color: '#fff', fontSize: 32, fontWeight: '300', marginTop: -3 },
});

export default ExperienceScreen;