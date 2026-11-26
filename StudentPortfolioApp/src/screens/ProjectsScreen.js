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
  Image,
  Linking,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// STATUS CONFIG
// ─────────────────────────────────────────────
const STATUS_CONFIG = {
  'Planning': { color: '#95a5a6', icon: '📝', bg: '#ecf0f1' },
  'In Progress': { color: '#f39c12', icon: '🔨', bg: '#fef5e7' },
  'Completed': { color: '#27ae60', icon: '✅', bg: '#e8f5e9' },
  'On Hold': { color: '#e74c3c', icon: '⏸️', bg: '#fee' },
};

const TYPE_ICONS = {
  Individual: '👤',
  Group: '👥',
  Capstone: '🎓',
  'Industrial Attachment': '🏭',
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const ProjectsScreen = ({ navigation }) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const loadProjects = async () => {
    try {
      const response = await api.getProjects();
      if (Array.isArray(response)) {
        setProjects(response);
      }
    } catch (error) {
      console.error('Error loading projects:', error);
      Alert.alert('Error', 'Failed to load projects');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadProjects();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadProjects();
  };

  const handleDelete = (project) => {
    Alert.alert(
      'Delete Project',
      `Remove "${project.title}" from your portfolio?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteProject(project.id);
              loadProjects();
            } catch (error) {
              Alert.alert('Error', 'Failed to delete project');
            }
          },
        },
      ]
    );
  };

  const openLink = (url) => {
    if (!url) return;
    const fullUrl = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(fullUrl).catch(() =>
      Alert.alert('Error', 'Cannot open this link')
    );
  };

  // ─────────────────────────────────────────────
  // FILTER
  // ─────────────────────────────────────────────
  const filteredProjects = projects.filter((p) => {
    if (activeFilter === 'all') return true;
    return p.status === activeFilter;
  });

  const stats = {
    total: projects.length,
    inProgress: projects.filter((p) => p.status === 'In Progress').length,
    completed: projects.filter((p) => p.status === 'Completed').length,
    planning: projects.filter((p) => p.status === 'Planning').length,
  };

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const status = STATUS_CONFIG[item.status] || STATUS_CONFIG['Planning'];
    const techList = item.technologies
      ? item.technologies.split(',').map((t) => t.trim()).filter(Boolean)
      : [];

    return (
      <View style={styles.projectCard}>
        {/* Featured Image */}
        {item.image_url ? (
          <Image
            source={{ uri: item.image_url }}
            style={styles.projectImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Text style={styles.placeholderIcon}>📁</Text>
          </View>
        )}

        {/* Status + Type Badges */}
        <View style={styles.badgeRow}>
          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusText, { color: status.color }]}>
              {status.icon} {item.status}
            </Text>
          </View>
          {item.project_type && (
            <View style={styles.typeBadge}>
              <Text style={styles.typeText}>
                {TYPE_ICONS[item.project_type] || '📌'} {item.project_type}
              </Text>
            </View>
          )}
        </View>

        {/* Title + Description */}
        <Text style={styles.projectTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.projectDescription} numberOfLines={3}>
          {item.description}
        </Text>

        {/* Tech Chips */}
        {techList.length > 0 && (
          <View style={styles.techChipsRow}>
            {techList.slice(0, 4).map((tech, idx) => (
              <View key={idx} style={styles.techChip}>
                <Text style={styles.techChipText}>{tech}</Text>
              </View>
            ))}
            {techList.length > 4 && (
              <View style={styles.techChip}>
                <Text style={styles.techChipText}>+{techList.length - 4}</Text>
              </View>
            )}
          </View>
        )}

        {/* Links */}
        <View style={styles.linksRow}>
          {item.project_url ? (
            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => openLink(item.project_url)}
            >
              <Text style={styles.linkText}>🌐 View Demo</Text>
            </TouchableOpacity>
          ) : null}
          {item.github_url ? (
            <TouchableOpacity
              style={styles.linkButton}
              onPress={() => openLink(item.github_url)}
            >
              <Text style={styles.linkText}>💻 GitHub</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={() => navigation.navigate('AddProject', { project: item })}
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
        {projects.length > 0 && (
          <View style={styles.statsCard}>
            <Text style={styles.statsTitle}>📊 Project Stats</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#f39c12' }]}>
                  {stats.inProgress}
                </Text>
                <Text style={styles.statLabel}>In Progress</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#27ae60' }]}>
                  {stats.completed}
                </Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#95a5a6' }]}>
                  {stats.planning}
                </Text>
                <Text style={styles.statLabel}>Planning</Text>
              </View>
            </View>
          </View>
        )}

        {/* Filters */}
        {projects.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {[
              { key: 'all', label: 'All', count: stats.total },
              { key: 'In Progress', label: '🔨 In Progress', count: stats.inProgress },
              { key: 'Completed', label: '✅ Completed', count: stats.completed },
              { key: 'Planning', label: '📝 Planning', count: stats.planning },
            ].map((f) => (
              <TouchableOpacity
                key={f.key}
                style={[
                  styles.filterChip,
                  activeFilter === f.key && styles.filterChipActive,
                ]}
                onPress={() => setActiveFilter(f.key)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    activeFilter === f.key && styles.filterChipTextActive,
                  ]}
                >
                  {f.label} ({f.count})
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Projects List */}
        {projects.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📁</Text>
            <Text style={styles.emptyTitle}>No projects yet</Text>
            <Text style={styles.emptyText}>
              Add your first project to showcase your work
            </Text>
          </View>
        ) : filteredProjects.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔍</Text>
            <Text style={styles.emptyTitle}>No projects match</Text>
            <TouchableOpacity onPress={() => setActiveFilter('all')}>
              <Text style={styles.clearFilter}>Show all projects</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredProjects}
            renderItem={renderItem}
            keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
            contentContainerStyle={styles.listContainer}
            scrollEnabled={false}
          />
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddProject')}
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
    backgroundColor: '#fff',
    margin: 15, marginBottom: 10,
    borderRadius: 12, padding: 16,
    elevation: 2,
  },
  statsTitle: {
    fontSize: 15, fontWeight: 'bold',
    color: '#2c3e50', marginBottom: 12,
  },
  statsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  statLabel: { fontSize: 10, color: '#95a5a6', marginTop: 2 },

  // Filter
  filterRow: {
    paddingHorizontal: 15, paddingBottom: 10, gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1, borderColor: '#e0e0e0',
    marginRight: 8,
  },
  filterChipActive: { backgroundColor: '#3498db', borderColor: '#3498db' },
  filterChipText: { fontSize: 12, color: '#7f8c8d', fontWeight: '600' },
  filterChipTextActive: { color: '#fff' },

  // Card
  listContainer: { padding: 15, paddingTop: 5, paddingBottom: 100 },
  projectCard: {
    backgroundColor: '#fff', borderRadius: 14,
    marginBottom: 14, elevation: 3, overflow: 'hidden',
  },
  projectImage: { width: '100%', height: 160 },
  imagePlaceholder: {
    width: '100%', height: 120,
    backgroundColor: '#e8f4fd',
    justifyContent: 'center', alignItems: 'center',
  },
  placeholderIcon: { fontSize: 40 },
  badgeRow: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 6, padding: 14, paddingBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
  },
  statusText: { fontSize: 11, fontWeight: 'bold' },
  typeBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
    backgroundColor: '#f0f0f0',
  },
  typeText: { fontSize: 11, fontWeight: '600', color: '#555' },

  projectTitle: {
    fontSize: 17, fontWeight: 'bold', color: '#2c3e50',
    paddingHorizontal: 14, marginBottom: 6,
  },
  projectDescription: {
    fontSize: 13, color: '#7f8c8d', lineHeight: 19,
    paddingHorizontal: 14, marginBottom: 10,
  },

  // Tech chips
  techChipsRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 6,
    paddingHorizontal: 14, marginBottom: 12,
  },
  techChip: {
    backgroundColor: '#e8f4fd',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 8,
  },
  techChipText: { fontSize: 11, color: '#2980b9', fontWeight: '600' },

  // Links
  linksRow: {
    flexDirection: 'row', gap: 8,
    paddingHorizontal: 14, marginBottom: 10,
  },
  linkButton: {
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: '#f0f7ff', borderRadius: 8,
    borderWidth: 1, borderColor: '#3498db',
  },
  linkText: { fontSize: 12, color: '#3498db', fontWeight: '600' },

  // Actions
  actionsRow: {
    flexDirection: 'row',
    borderTopWidth: 1, borderTopColor: '#f0f0f0',
    paddingHorizontal: 14, paddingVertical: 10, gap: 8,
  },
  actionBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 8,
    backgroundColor: '#f0f7ff', alignItems: 'center',
  },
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

export default ProjectsScreen;