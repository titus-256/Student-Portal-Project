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
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// CONFIG
// ─────────────────────────────────────────────
const PROFICIENCY_CONFIG = {
  Beginner: { color: '#e74c3c', bg: '#fee', label: 'Beginner', icon: '🌱', level: 1 },
  Intermediate: { color: '#f39c12', bg: '#fef5e7', label: 'Intermediate', icon: '⚡', level: 2 },
  Advanced: { color: '#3498db', bg: '#e8f4fd', label: 'Advanced', icon: '🚀', level: 3 },
  Fluent: { color: '#9b59b6', bg: '#f4e8fd', label: 'Fluent', icon: '🎯', level: 4 },
  Native: { color: '#27ae60', bg: '#e8f5e9', label: 'Native', icon: '👑', level: 5 },
};

const PROFICIENCY_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Fluent', 'Native'];

const getFlag = (language) => {
  if (!language) return '🗣️';
  const l = language.toLowerCase();
  if (l.includes('english')) return '🇬🇧';
  if (l.includes('swahili')) return '🇹🇿';
  if (l.includes('luganda')) return '🇺🇬';
  if (l.includes('french')) return '🇫🇷';
  if (l.includes('arabic')) return '🇸🇦';
  if (l.includes('spanish')) return '🇪🇸';
  if (l.includes('german')) return '🇩🇪';
  if (l.includes('chinese') || l.includes('mandarin')) return '🇨🇳';
  if (l.includes('acholi') || l.includes('luo')) return '🇺🇬';
  return '🗣️';
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const LanguagesScreen = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ language: '', proficiency_level: 'Intermediate' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.getLanguages();
      if (Array.isArray(res)) {
        // Sort by proficiency level (highest first)
        const sorted = res.sort((a, b) => {
          const aLvl = PROFICIENCY_CONFIG[a.proficiency_level]?.level || 0;
          const bLvl = PROFICIENCY_CONFIG[b.proficiency_level]?.level || 0;
          return bLvl - aLvl;
        });
        setItems(sorted);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to load languages');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));

  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ language: '', proficiency_level: 'Intermediate' });
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      language: item.language || '',
      proficiency_level: item.proficiency_level || 'Intermediate',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.language.trim()) {
      Alert.alert('Error', 'Language name is required');
      return;
    }
    if (formData.language.trim().length < 2) {
      Alert.alert('Error', 'Language name is too short');
      return;
    }

    setSaving(true);
    try {
      let res;
      if (editingId) {
        res = await api.updateLanguage(editingId, formData);
      } else {
        res = await api.addLanguage(formData);
      }

      if (res.success) {
        setModalVisible(false);
        load();
      } else {
        Alert.alert('Error', res.error || 'Failed to save');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Network error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item) => {
    Alert.alert(
      'Delete Language',
      `Remove "${item.language}" from your languages?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteLanguage(item.id);
              load();
            } catch (e) {
              Alert.alert('Error', 'Failed to delete');
            }
          },
        },
      ]
    );
  };

  // ─────────────────────────────────────────────
  // STATS
  // ─────────────────────────────────────────────
  const stats = {
    total: items.length,
    fluent: items.filter((i) => ['Fluent', 'Native'].includes(i.proficiency_level)).length,
    learning: items.filter((i) => ['Beginner', 'Intermediate'].includes(i.proficiency_level)).length,
  };

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const config = PROFICIENCY_CONFIG[item.proficiency_level] || PROFICIENCY_CONFIG.Beginner;

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.flagCircle, { backgroundColor: config.bg }]}>
            <Text style={styles.flag}>{getFlag(item.language)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.languageName}>{item.language}</Text>
            <View style={[styles.proficiencyBadge, { backgroundColor: config.color }]}>
              <Text style={styles.proficiencyText}>
                {config.icon} {config.label}
              </Text>
            </View>
          </View>
          <View style={styles.levelDots}>
            {[1, 2, 3, 4, 5].map((dot) => (
              <View
                key={dot}
                style={[
                  styles.dot,
                  dot <= config.level && { backgroundColor: config.color },
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={() => openEdit(item)}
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
            <Text style={styles.statsTitle}>🗣️ Languages Overview</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#27ae60' }]}>{stats.fluent}</Text>
                <Text style={styles.statLabel}>Fluent+</Text>
              </View>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: '#f39c12' }]}>{stats.learning}</Text>
                <Text style={styles.statLabel}>Learning</Text>
              </View>
            </View>
          </View>
        )}

        {items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🗣️</Text>
            <Text style={styles.emptyTitle}>No languages yet</Text>
            <Text style={styles.emptyText}>
              Add the languages you speak to show your communication skills
            </Text>
          </View>
        ) : (
          <FlatList
            data={items}
            renderItem={renderItem}
            keyExtractor={(i) => i.id.toString()}
            contentContainerStyle={styles.listContainer}
            scrollEnabled={false}
          />
        )}
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={openAdd} activeOpacity={0.8}>
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>

      {/* Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Language' : 'Add Language'}
              </Text>

              <View style={styles.field}>
                <Text style={styles.label}>Language *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., English, Swahili, Luganda"
                  placeholderTextColor="#999"
                  value={formData.language}
                  onChangeText={(t) => setFormData({ ...formData, language: t })}
                  autoCapitalize="words"
                  maxLength={50}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Proficiency Level</Text>
                <View style={styles.chipRow}>
                  {PROFICIENCY_LEVELS.map((level) => {
                    const cfg = PROFICIENCY_CONFIG[level];
                    const isSelected = formData.proficiency_level === level;
                    return (
                      <TouchableOpacity
                        key={level}
                        style={[
                          styles.chip,
                          isSelected && { backgroundColor: cfg.color, borderColor: cfg.color },
                        ]}
                        onPress={() => setFormData({ ...formData, proficiency_level: level })}
                      >
                        <Text style={styles.chipIcon}>{cfg.icon}</Text>
                        <Text style={[styles.chipText, isSelected && { color: '#fff' }]}>
                          {cfg.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.cancelBtn]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalBtn, styles.saveBtn]}
                  onPress={handleSave}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.saveBtnText}>
                      {editingId ? 'Update' : 'Add'}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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

  listContainer: { padding: 15, paddingTop: 5, paddingBottom: 100 },

  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  flagCircle: {
    width: 50, height: 50, borderRadius: 25,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  flag: { fontSize: 26 },
  languageName: {
    fontSize: 16, fontWeight: 'bold', color: '#2c3e50',
    marginBottom: 6,
  },
  proficiencyBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10, paddingVertical: 4,
    borderRadius: 12,
  },
  proficiencyText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  levelDots: { flexDirection: 'row', gap: 3 },
  dot: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: '#e0e0e0',
  },

  actions: {
    flexDirection: 'row', gap: 8, paddingTop: 12,
    borderTopWidth: 1, borderTopColor: '#f0f0f0',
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

  fab: {
    position: 'absolute', right: 20, bottom: 20,
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#3498db',
    justifyContent: 'center', alignItems: 'center', elevation: 8,
    shadowColor: '#3498db', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4, shadowRadius: 8,
  },
  fabIcon: { color: '#fff', fontSize: 32, fontWeight: '300', marginTop: -3 },

  // Modal
  modalOverlay: {
    flex: 1, justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 20, fontWeight: 'bold', color: '#2c3e50',
    textAlign: 'center', marginBottom: 20,
  },
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#f8f9fa', borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: '#e0e0e0', fontSize: 15,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1, borderColor: '#e0e0e0',
  },
  chipIcon: { fontSize: 14 },
  chipText: { fontSize: 13, color: '#7f8c8d', fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#ecf0f1' },
  cancelBtnText: { color: '#7f8c8d', fontWeight: '600' },
  saveBtn: { backgroundColor: '#27ae60' },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
});

export default LanguagesScreen;