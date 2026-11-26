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
// HELPER: Proficiency Level Display
// ─────────────────────────────────────────────
const getLevelInfo = (level) => {
  const levels = {
    1: { label: 'Beginner', color: '#e74c3c', icon: '🌱' },
    2: { label: 'Elementary', color: '#e67e22', icon: '📖' },
    3: { label: 'Intermediate', color: '#f39c12', icon: '⚡' },
    4: { label: 'Advanced', color: '#27ae60', icon: '🚀' },
    5: { label: 'Expert', color: '#16a085', icon: '👑' },
  };
  return levels[level] || levels[1];
};

// ─────────────────────────────────────────────
// HELPER: Trade Category Icons
// ─────────────────────────────────────────────
const getTradeIcon = (tradeName) => {
  if (!tradeName) return '🛠️';
  const name = tradeName.toLowerCase();
  if (name.includes('information') || name.includes('it')) return '💻';
  if (name.includes('electrical')) return '⚡';
  if (name.includes('plumb')) return '🔧';
  if (name.includes('carpent')) return '🪵';
  if (name.includes('weld')) return '🔥';
  if (name.includes('auto')) return '🚗';
  if (name.includes('hair')) return '💇';
  if (name.includes('cater')) return '🍳';
  if (name.includes('mason')) return '🧱';
  if (name.includes('paint')) return '🎨';
  return '🛠️';
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const SkillsScreen = ({ navigation }) => {
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all', 'expert', 'advanced', etc.

  const loadSkills = async () => {
    try {
      const response = await api.getSkills();
      if (Array.isArray(response)) {
        setSkills(response);
      }
    } catch (error) {
      console.error('Error loading skills:', error);
      Alert.alert('Error', 'Failed to load skills');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadSkills();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadSkills();
  };

  const handleDelete = (skill) => {
    Alert.alert(
      'Delete Skill',
      `Remove "${skill.skill_name}" from your portfolio?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteSkill(skill.id);
              loadSkills();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete skill');
            }
          },
        },
      ]
    );
  };

  // ─────────────────────────────────────────────
  // FILTERS
  // ─────────────────────────────────────────────
  const filteredSkills = skills.filter((s) => {
    if (activeFilter === 'all') return true;
    if (activeFilter === 'expert') return s.proficiency_level >= 5;
    if (activeFilter === 'advanced') return s.proficiency_level === 4;
    if (activeFilter === 'intermediate') return s.proficiency_level === 3;
    if (activeFilter === 'beginner') return s.proficiency_level <= 2;
    return true;
  });

  // ─────────────────────────────────────────────
  // STATS
  // ─────────────────────────────────────────────
  const stats = {
    total: skills.length,
    expert: skills.filter((s) => s.proficiency_level >= 5).length,
    advanced: skills.filter((s) => s.proficiency_level === 4).length,
    intermediate: skills.filter((s) => s.proficiency_level === 3).length,
    beginner: skills.filter((s) => s.proficiency_level <= 2).length,
    avgLevel: skills.length > 0
      ? (skills.reduce((sum, s) => sum + s.proficiency_level, 0) / skills.length).toFixed(1)
      : 0,
  };

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const levelInfo = getLevelInfo(item.proficiency_level);
    const tradeIcon = getTradeIcon(item.trade_name);

    return (
      <View style={styles.skillCard}>
        {/* Category Icon */}
        <View style={[styles.iconCircle, { backgroundColor: levelInfo.color + '20' }]}>
          <Text style={styles.iconText}>{tradeIcon}</Text>
        </View>

        {/* Skill Details */}
        <View style={styles.skillContent}>
          <View style={styles.skillHeader}>
            <Text style={styles.skillName} numberOfLines={1}>
              {item.skill_name}
            </Text>
            <View style={[styles.levelBadge, { backgroundColor: levelInfo.color }]}>
              <Text style={styles.levelBadgeText}>
                {levelInfo.icon} {levelInfo.label}
              </Text>
            </View>
          </View>

          {/* Category */}
          {item.trade_name && (
            <Text style={styles.tradeName}>{item.trade_name}</Text>
          )}

          {/* Years of Experience */}
          {item.years_of_experience > 0 && (
            <Text style={styles.experience}>
              💼 {item.years_of_experience} year{item.years_of_experience != 1 ? 's' : ''} experience
            </Text>
          )}

          {/* Proficiency Bar */}
          <View style={styles.proficiencyRow}>
            <View style={styles.proficiencyBar}>
              <View
                style={[
                  styles.proficiencyFill,
                  {
                    width: `${(item.proficiency_level / 5) * 100}%`,
                    backgroundColor: levelInfo.color,
                  },
                ]}
              />
            </View>
            <Text style={[styles.proficiencyScore, { color: levelInfo.color }]}>
              {item.proficiency_level}/5
            </Text>
          </View>

          {/* Stars Visual */}
          <View style={styles.starsRow}>
            {[1, 2, 3, 4, 5].map((star) => (
              <Text
                key={star}
                style={[
                  styles.star,
                  star <= item.proficiency_level && { color: levelInfo.color },
                ]}
              >
                ★
              </Text>
            ))}
          </View>
        </View>

        {/* Delete Button */}
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => handleDelete(item)}
        >
          <Text style={styles.deleteIcon}>🗑️</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ─────────────────────────────────────────────
  // LOADING STATE
  // ─────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  // ─────────────────────────────────────────────
  // MAIN RENDER
  // ─────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* ═══ STATS HEADER ═══ */}
        {skills.length > 0 && (
          <View style={styles.statsCard}>
            <View style={styles.statsHeader}>
              <Text style={styles.statsTitle}>📊 Skills Overview</Text>
              <Text style={styles.statsAvg}>Avg: {stats.avgLevel}/5</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#16a085' }]}>{stats.expert}</Text>
                <Text style={styles.statLabel}>Expert</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#27ae60' }]}>{stats.advanced}</Text>
                <Text style={styles.statLabel}>Advanced</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#f39c12' }]}>{stats.intermediate}</Text>
                <Text style={styles.statLabel}>Inter.</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#e74c3c' }]}>{stats.beginner}</Text>
                <Text style={styles.statLabel}>Beginner</Text>
              </View>
            </View>
          </View>
        )}

        {/* ═══ FILTER CHIPS ═══ */}
        {skills.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {[
              { key: 'all', label: 'All Skills', count: stats.total },
              { key: 'expert', label: '👑 Expert', count: stats.expert },
              { key: 'advanced', label: '🚀 Advanced', count: stats.advanced },
              { key: 'intermediate', label: '⚡ Intermediate', count: stats.intermediate },
              { key: 'beginner', label: '🌱 Beginner', count: stats.beginner },
            ].map((filter) => (
              <TouchableOpacity
                key={filter.key}
                style={[
                  styles.filterChip,
                  activeFilter === filter.key && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter(filter.key)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    activeFilter === filter.key && styles.filterChipTextActive,
                  ]}
                >
                  {filter.label} ({filter.count})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ═══ EMPTY STATE ═══ */}
        {skills.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>💡</Text>
            <Text style={styles.emptyTitle}>No skills yet</Text>
            <Text style={styles.emptyText}>
              Add your first skill to showcase your abilities to employers
            </Text>
          </View>
        ) : filteredSkills.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No skills match this filter</Text>
            <TouchableOpacity onPress={() => setActiveFilter('all')}>
              <Text style={styles.clearFilter}>Show all skills</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredSkills}
            renderItem={renderItem}
            keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
            contentContainerStyle={styles.listContainer}
            scrollEnabled={false} // Scroll handled by parent ScrollView
          />
        )}
      </ScrollView>

      {/* ═══ FLOATING ADD BUTTON ═══ */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddSkill')}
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
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // ── Stats Card ──
  statsCard: {
    backgroundColor: '#fff',
    margin: 15,
    marginBottom: 10,
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  statsAvg: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3498db',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  statLabel: {
    fontSize: 10,
    color: '#95a5a6',
    marginTop: 2,
  },

  // ── Filter Chips ──
  filterRow: {
    paddingHorizontal: 15,
    paddingBottom: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#3498db',
    borderColor: '#3498db',
  },
  filterChipText: {
    fontSize: 12,
    color: '#7f8c8d',
    fontWeight: '600',
  },
  filterChipTextActive: {
    color: '#fff',
  },

  // ── Skill Card ──
  listContainer: {
    padding: 15,
    paddingTop: 5,
    paddingBottom: 100, // Space for FAB
  },
  skillCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 24,
  },
  skillContent: {
    flex: 1,
  },
  skillHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  skillName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2c3e50',
    flex: 1,
    marginRight: 8,
  },
  levelBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  levelBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  tradeName: {
    fontSize: 11,
    color: '#3498db',
    fontWeight: '600',
    marginBottom: 4,
  },
  experience: {
    fontSize: 11,
    color: '#7f8c8d',
    marginBottom: 6,
  },
  proficiencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  proficiencyBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#ecf0f1',
    borderRadius: 3,
    overflow: 'hidden',
    marginRight: 8,
  },
  proficiencyFill: {
    height: '100%',
    borderRadius: 3,
  },
  proficiencyScore: {
    fontSize: 11,
    fontWeight: 'bold',
    minWidth: 30,
  },
  starsRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  star: {
    fontSize: 12,
    color: '#ecf0f1',
    marginRight: 2,
  },
  deleteButton: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 8,
  },
  deleteIcon: {
    fontSize: 20,
  },

  // ── Empty State ──
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
  },
  emptyIcon: {
    fontSize: 60,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#95a5a6',
    textAlign: 'center',
    lineHeight: 20,
  },
  clearFilter: {
    marginTop: 12,
    fontSize: 14,
    color: '#3498db',
    fontWeight: '600',
  },

  // ── Floating Action Button ──
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#3498db',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  fabIcon: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '300',
    marginTop: -3,
  },
});

export default SkillsScreen;