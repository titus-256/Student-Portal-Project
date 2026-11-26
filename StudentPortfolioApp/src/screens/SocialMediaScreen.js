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
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// PLATFORMS CONFIG
// ─────────────────────────────────────────────
const PLATFORMS = [
  { name: 'GitHub', icon: '🐙', color: '#333333', placeholder: 'https://github.com/username' },
  { name: 'LinkedIn', icon: '💼', color: '#0077b5', placeholder: 'https://linkedin.com/in/username' },
  { name: 'Twitter', icon: '🐦', color: '#1da1f2', placeholder: 'https://twitter.com/username' },
  { name: 'Facebook', icon: '📘', color: '#1877f2', placeholder: 'https://facebook.com/username' },
  { name: 'Instagram', icon: '📷', color: '#e4405f', placeholder: 'https://instagram.com/username' },
  { name: 'YouTube', icon: '▶️', color: '#ff0000', placeholder: 'https://youtube.com/@username' },
  { name: 'Portfolio', icon: '🌐', color: '#3498db', placeholder: 'https://yourwebsite.com' },
  { name: 'Behance', icon: '🎨', color: '#1769ff', placeholder: 'https://behance.net/username' },
  { name: 'Dribbble', icon: '🏀', color: '#ea4c89', placeholder: 'https://dribbble.com/username' },
  { name: 'Other', icon: '🔗', color: '#95a5a6', placeholder: 'https://...' },
];

const getPlatformConfig = (platformName) => {
  return PLATFORMS.find((p) => p.name.toLowerCase() === platformName?.toLowerCase()) || PLATFORMS[PLATFORMS.length - 1];
};

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const SocialMediaScreen = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    platform: 'GitHub',
    url: '',
    username: '',
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.getSocialMedia();
      if (Array.isArray(res)) setItems(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load social links');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));

  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ platform: 'GitHub', url: '', username: '' });
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      platform: item.platform || 'GitHub',
      url: item.url || '',
      username: item.username || '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.url.trim()) {
      Alert.alert('Error', 'URL is required');
      return;
    }

    // Basic URL validation
    const urlPattern = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$/i;
    if (!urlPattern.test(formData.url.trim())) {
      Alert.alert('Error', 'Please enter a valid URL');
      return;
    }

    setSaving(true);
    try {
      let res;
      if (editingId) {
        res = await api.updateSocialMedia(editingId, formData);
      } else {
        res = await api.addSocialMedia(formData);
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
      'Delete Link',
      `Remove "${item.platform}" link from your profile?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.deleteSocialMedia(item.id);
              load();
            } catch (e) {
              Alert.alert('Error', 'Failed to delete');
            }
          },
        },
      ]
    );
  };

  const openLink = (url) => {
    if (!url) return;
    const full = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(full).catch(() => Alert.alert('Error', 'Cannot open link'));
  };

  // ─────────────────────────────────────────────
  // STATS
  // ─────────────────────────────────────────────
  const stats = {
    total: items.length,
  };

  // ─────────────────────────────────────────────
  // RENDER ITEM
  // ─────────────────────────────────────────────
  const renderItem = ({ item }) => {
    const config = getPlatformConfig(item.platform);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => openLink(item.url)}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.iconCircle, { backgroundColor: config.color + '20' }]}>
            <Text style={styles.iconText}>{config.icon}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.platformName}>{item.platform}</Text>
            {item.username && (
              <Text style={[styles.username, { color: config.color }]}>
                @{item.username}
              </Text>
            )}
            <Text style={styles.url} numberOfLines={1}>
              {item.url}
            </Text>
          </View>
          <Text style={styles.openIcon}>↗</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.editBtn]}
            onPress={(e) => {
              e.stopPropagation?.();
              openEdit(item);
            }}
          >
            <Text style={styles.editText}>✏️ Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.deleteBtn]}
            onPress={(e) => {
              e.stopPropagation?.();
              handleDelete(item);
            }}
          >
            <Text style={styles.deleteText}>🗑️ Delete</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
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
            <Text style={styles.statsTitle}>🔗 Social Links</Text>
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{stats.total}</Text>
                <Text style={styles.statLabel}>Total Links</Text>
              </View>
            </View>
            <Text style={styles.statsHint}>
              💡 Tap any link to open it — employers can also click them
            </Text>
          </View>
        )}

        {items.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔗</Text>
            <Text style={styles.emptyTitle}>No social links yet</Text>
            <Text style={styles.emptyText}>
              Add your GitHub, LinkedIn, portfolio, and other professional links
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
                {editingId ? 'Edit Link' : 'Add Social Link'}
              </Text>

              <View style={styles.field}>
                <Text style={styles.label}>Platform *</Text>
                <View style={styles.chipRow}>
                  {PLATFORMS.map((p) => (
                    <TouchableOpacity
                      key={p.name}
                      style={[
                        styles.chip,
                        formData.platform === p.name && {
                          backgroundColor: p.color,
                          borderColor: p.color,
                        },
                      ]}
                      onPress={() => setFormData({ ...formData, platform: p.name })}
                    >
                      <Text style={styles.chipIcon}>{p.icon}</Text>
                      <Text
                        style={[
                          styles.chipText,
                          formData.platform === p.name && { color: '#fff' },
                        ]}
                      >
                        {p.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>URL *</Text>
                <TextInput
                  style={styles.input}
                  placeholder={
                    getPlatformConfig(formData.platform).placeholder
                  }
                  placeholderTextColor="#999"
                  value={formData.url}
                  onChangeText={(t) => setFormData({ ...formData, url: t })}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Username (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g., johndoe"
                  placeholderTextColor="#999"
                  value={formData.username}
                  onChangeText={(t) => setFormData({ ...formData, username: t })}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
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
  statsRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
  statItem: { alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  statLabel: { fontSize: 11, color: '#95a5a6', marginTop: 2 },
  statsHint: {
    fontSize: 11, color: '#3498db',
    fontStyle: 'italic', textAlign: 'center',
  },

  listContainer: { padding: 15, paddingTop: 5, paddingBottom: 100 },

  card: {
    backgroundColor: '#fff', borderRadius: 14, padding: 16,
    marginBottom: 12, elevation: 3,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconCircle: {
    width: 50, height: 50, borderRadius: 25,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  iconText: { fontSize: 24 },
  platformName: {
    fontSize: 16, fontWeight: 'bold', color: '#2c3e50',
    marginBottom: 4,
  },
  username: {
    fontSize: 12, fontWeight: '600', marginBottom: 2,
  },
  url: { fontSize: 11, color: '#95a5a6' },
  openIcon: {
    fontSize: 22, color: '#3498db',
    marginLeft: 8, fontWeight: '300',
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
  saveBtn: { backgroundColor: '#3498db' },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
});

export default SocialMediaScreen;