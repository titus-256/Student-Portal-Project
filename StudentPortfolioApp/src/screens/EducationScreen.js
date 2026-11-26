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
// HELPERS — VOCATIONAL
// ─────────────────────────────────────────────

/**
 * Detect the type of qualification and return appropriate icon
 */
const getQualificationIcon = (degree) => {
  if (!degree) return '📜';
  const d = degree.toLowerCase();
  if (d.includes('certificate')) return '📜';
  if (d.includes('diploma')) return '📗';
  if (d.includes('trade test')) return '🎖️';
  if (d.includes('apprentice')) return '👨‍🏭';
  if (d.includes('attachment')) return '🏢';
  if (d.includes('internship')) return '💼';
  if (d.includes('level 1')) return '1️⃣';
  if (d.includes('level 2')) return '2️⃣';
  if (d.includes('level 3')) return '3️⃣';
  return '📘';
};

/**
 * Determine if it's a formal qualification or on-the-job training
 */
const getEducationCategory = (degree) => {
  if (!degree) return 'formal';
  const d = degree.toLowerCase();
  if (d.includes('attachment') || d.includes('apprentice') || d.includes('internship')) {
    return 'work-based';
  }
  return 'formal';
};

const formatDate = (dateStr) => {
  if (!dateStr) return 'Present';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return 'Present';
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
};

const getDuration = (start, end, isCurrent) => {
  if (!start) return '';
  const startDate = new Date(start);
  const endDate = isCurrent || !end ? new Date() : new Date(end);
  const months = (endDate.getFullYear() - startDate.getFullYear()) * 12 
               + (endDate.getMonth() - startDate.getMonth());
  if (months < 1) return 'Less than 1 month';
  if (months < 12) return `${months} month${months !== 1 ? 's' : ''}`;
  const years = (months / 12).toFixed(1);
  return `${years} year${parseFloat(years) !== 1 ? 's' : ''}`;
};

/**
 * Parse description into structured vocational info
 */
const parseVocationalInfo = (description) => {
  if (!description) return { level: null, tradeTest: null, supervisor: null, notes: null };
  
  const info = { level: null, tradeTest: null, supervisor: null, notes: description };
  
  // Try to extract structured fields
  const levelMatch = description.match(/Level[:\s]+([^\n•]+)/i);
  if (levelMatch) {
    info.level = levelMatch[1].trim();
    info.notes = info.notes.replace(levelMatch[0], '').trim();
  }
  
  const testMatch = description.match(/Trade\s*Test[:\s]+([^\n•]+)/i);
  if (testMatch) {
    info.tradeTest = testMatch[1].trim();
    info.notes = info.notes.replace(testMatch[0], '').trim();
  }
  
  const supMatch = description.match(/Supervisor[:\s]+([^\n•]+)/i);
  if (supMatch) {
    info.supervisor = supMatch[1].trim();
    info.notes = info.notes.replace(supMatch[0], '').trim();
  }
  
  return info;
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const EducationScreen = ({ navigation }) => {
  const [education, setEducation] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const loadEducation = async () => {
    try {
      const response = await api.getEducation();
      if (Array.isArray(response)) {
        const sorted = response.sort((a, b) => {
          if (a.is_current == 1 && b.is_current != 1) return -1;
          if (a.is_current != 1 && b.is_current == 1) return 1;
          return new Date(b.start_date || 0) - new Date(a.start_date || 0);
        });
        setEducation(sorted);
      }
    } catch (error) {
      console.error('Error loading education:', error);
      Alert.alert('Error', 'Failed to load qualifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadEducation();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadEducation();
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Qualification',
      `Remove "${item.degree}" from your qualifications?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteEducation(item.id);
              loadEducation();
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
  const filteredEducation = education.filter((e) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'current') return e.is_current == 1;
    if (activeFilter === 'formal') return getEducationCategory(e.degree) === 'formal';
    if (activeFilter === 'work') return getEducationCategory(e.degree) === 'work-based';
    return true;
  });

  const stats = {
    total: education.length,
    current: education.filter((e) => e.is_current == 1).length,
    formal: education.filter((e) => getEducationCategory(e.degree) === 'formal').length,
    workBased: education.filter((e) => getEducationCategory(e.degree) === 'work-based').length,
  };

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const isCurrent = item.is_current == 1;
    const duration = getDuration(item.start_date, item.end_date, isCurrent);
    const icon = getQualificationIcon(item.degree);
    const category = getEducationCategory(item.degree);
    const vocational = parseVocationalInfo(item.description);
    const isWorkBased = category === 'work-based';

    return (
      <View style={styles.card}>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={[
            styles.iconCircle,
            isWorkBased ? styles.iconCircleWork : styles.iconCircleFormal,
            isCurrent && styles.iconCircleCurrent,
          ]}>
            <Text style={styles.iconText}>{icon}</Text>
          </View>
          <View style={styles.headerContent}>
            <Text style={styles.qualification}>{item.degree}</Text>
            <View style={styles.providerRow}>
              <Text style={styles.providerIcon}>{isWorkBased ? '🏢' : '🏭'}</Text>
              <Text style={styles.provider}>{item.institution}</Text>
            </View>
          </View>
        </View>

        {/* Badges Row */}
        <View style={styles.badgesRow}>
          {isCurrent && (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>🎓 IN PROGRESS</Text>
            </View>
          )}
          <View style={[styles.categoryBadge, isWorkBased ? styles.badgeWork : styles.badgeFormal]}>
            <Text style={styles.categoryBadgeText}>
              {isWorkBased ? '💼 Work-Based' : '📚 Formal Training'}
            </Text>
          </View>
        </View>

        {/* Trade */}
        {item.field_of_study && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🔧</Text>
            <Text style={styles.infoLabel}>Trade:</Text>
            <Text style={styles.infoValue}>{item.field_of_study}</Text>
          </View>
        )}

        {/* Level (from description) */}
        {vocational.level && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📊</Text>
            <Text style={styles.infoLabel}>Level:</Text>
            <Text style={styles.infoValue}>{vocational.level}</Text>
          </View>
        )}

        {/* Trade Test Grade */}
        {vocational.tradeTest && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🎯</Text>
            <Text style={styles.infoLabel}>Trade Test:</Text>
            <Text style={[styles.infoValue, { color: '#e67e22', fontWeight: '600' }]}>
              {vocational.tradeTest}
            </Text>
          </View>
        )}

        {/* Supervisor */}
        {vocational.supervisor && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>👨‍🏫</Text>
            <Text style={styles.infoLabel}>Supervisor:</Text>
            <Text style={styles.infoValue}>{vocational.supervisor}</Text>
          </View>
        )}

        {/* Dates */}
        <View style={styles.infoRow}>
          <Text style={styles.infoIcon}>📅</Text>
          <Text style={styles.infoLabel}>Duration:</Text>
          <Text style={styles.infoValue}>
            {formatDate(item.start_date)} – {isCurrent ? 'Present' : formatDate(item.end_date)}
          </Text>
          {duration && (
            <View style={styles.durationBadge}>
              <Text style={styles.durationText}>⏱️ {duration}</Text>
            </View>
          )}
        </View>

        {/* Grade */}
        {item.grade && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>🏆</Text>
            <Text style={styles.infoLabel}>Grade:</Text>
            <View style={styles.gradeBadge}>
              <Text style={styles.gradeText}>{item.grade}</Text>
            </View>
          </View>
        )}

        {/* Location */}
        {item.location && (
          <View style={styles.infoRow}>
            <Text style={styles.infoIcon}>📍</Text>
            <Text style={styles.infoValue}>{item.location}</Text>
          </View>
        )}

        {/* Notes / Additional Info */}
        {vocational.notes && vocational.notes.trim() !== '' && (
          <View style={styles.notesBox}>
            <Text style={styles.notesLabel}>📝 Additional Info</Text>
            <Text style={styles.notesText}>{vocational.notes.trim()}</Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => navigation.navigate('AddEditEducation', { education: item })}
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
  // LOADING
  // ─────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  // ─────────────────────────────────────────────
  // MAIN
  // ─────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Stats */}
        {education.length > 0 && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>🎓 My Qualifications</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#f39c12' }]}>{stats.current}</Text>
                <Text style={styles.statLabel}>Current</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#3498db' }]}>{stats.formal}</Text>
                <Text style={styles.statLabel}>Formal</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#9b59b6' }]}>{stats.workBased}</Text>
                <Text style={styles.statLabel}>Work-Based</Text>
              </View>
            </View>
          </View>
        )}

        {/* Filters */}
        {education.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {[
              { key: 'all', label: 'All', count: stats.total },
              { key: 'current', label: '🎓 Current', count: stats.current },
              { key: 'formal', label: '📚 Formal', count: stats.formal },
              { key: 'work', label: '💼 Work-Based', count: stats.workBased },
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

        {/* Education List */}
        {education.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🎓</Text>
            <Text style={styles.emptyTitle}>No qualifications yet</Text>
            <Text style={styles.emptyText}>
              Add your vocational certificates, diplomas, and trade tests to showcase your expertise
            </Text>
          </View>
        ) : filteredEducation.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No qualifications match</Text>
            <TouchableOpacity onPress={() => setActiveFilter('all')}>
              <Text style={styles.clearFilter}>Show all</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredEducation}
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
        onPress={() => navigation.navigate('AddEditEducation')}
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
  statLabel: { fontSize: 10, color: '#95a5a6', marginTop: 2 },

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
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  iconCircle: {
    width: 52, height: 52, borderRadius: 26,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  iconCircleFormal: { backgroundColor: '#e8f4fd' },
  iconCircleWork: { backgroundColor: '#f4e8fd' },
  iconCircleCurrent: { backgroundColor: '#e8f5e9', borderWidth: 2, borderColor: '#27ae60' },
  iconText: { fontSize: 26 },
  headerContent: { flex: 1 },
  qualification: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 4 },
  providerRow: { flexDirection: 'row', alignItems: 'center' },
  providerIcon: { fontSize: 12, marginRight: 4 },
  provider: { fontSize: 13, color: '#3498db', fontWeight: '600', flex: 1 },

  // Badges
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 12 },
  currentBadge: {
    backgroundColor: '#27ae60', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8,
  },
  currentBadgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  categoryBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  badgeFormal: { backgroundColor: '#e8f4fd' },
  badgeWork: { backgroundColor: '#f4e8fd' },
  categoryBadgeText: { fontSize: 10, fontWeight: 'bold' },

  // Info rows
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 5, flexWrap: 'wrap',
  },
  infoIcon: { fontSize: 13, marginRight: 6, width: 18 },
  infoLabel: { fontSize: 12, color: '#95a5a6', fontWeight: '500', marginRight: 6 },
  infoValue: { fontSize: 13, color: '#2c3e50', fontWeight: '500', flex: 1 },
  durationBadge: {
    backgroundColor: '#f0f0f0', paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 8, marginLeft: 6,
  },
  durationText: { fontSize: 10, color: '#666', fontWeight: '600' },
  gradeBadge: {
    backgroundColor: '#fff4e5', paddingHorizontal: 10, paddingVertical: 3,
    borderRadius: 8,
  },
  gradeText: { fontSize: 12, color: '#e67e22', fontWeight: 'bold' },

  // Notes
  notesBox: {
    backgroundColor: '#f8f9fa', borderRadius: 8, padding: 10,
    marginTop: 10, borderLeftWidth: 3, borderLeftColor: '#3498db',
  },
  notesLabel: { fontSize: 11, color: '#95a5a6', fontWeight: '600', marginBottom: 4 },
  notesText: { fontSize: 12, color: '#555', lineHeight: 18, fontStyle: 'italic' },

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
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: '#3498db',
    justifyContent: 'center', alignItems: 'center',
    elevation: 8,
    shadowColor: '#3498db',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8,
  },
  fabIcon: { color: '#fff', fontSize: 32, fontWeight: '300', marginTop: -3 },
});

export default EducationScreen;