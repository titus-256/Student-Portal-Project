import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, TextInput, Modal, ScrollView, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const AdminSettingsScreen = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    setting_key: '',
    setting_value: '',
    description: '',
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.adminGetSettings();
      if (Array.isArray(res)) setItems(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load settings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ setting_key: '', setting_value: '', description: '' });
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      setting_key: item.setting_key || '',
      setting_value: item.setting_value || '',
      description: item.description || '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.setting_key.trim()) {
      Alert.alert('Error', 'Setting key is required');
      return;
    }
    setSaving(true);
    try {
      let res;
      if (editingId) {
        // Only setting_value & description can be updated
        res = await api.adminUpdateSetting(editingId, {
          setting_value: formData.setting_value,
          description: formData.description,
        });
      } else {
        res = await api.adminCreateSetting(formData);
      }
      if (res.success) {
        setModalVisible(false);
        load();
      } else {
        Alert.alert('Error', res.error || 'Failed');
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item) => {
    Alert.alert('Delete Setting', `Delete "${item.setting_key}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            const r = await api.adminDeleteSetting(item.id);
            if (r.success) load();
            else Alert.alert('Error', r.error);
          } catch (e) {
            Alert.alert('Error', e.message);
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>⚙️</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.key}>{item.setting_key}</Text>
          <Text style={styles.value} numberOfLines={2}>{item.setting_value || '(empty)'}</Text>
          {item.description && (
            <Text style={styles.desc} numberOfLines={1}>{item.description}</Text>
          )}
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: '#3498db' }]}
          onPress={() => openEdit(item)}
        >
          <Text style={styles.actionText}>✏️ Edit</Text>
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

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.addButton} onPress={openAdd}>
        <Text style={styles.addButtonText}>+ Add Setting</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color="#1a1a2e" /></View>
      ) : items.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>⚙️</Text>
          <Text style={styles.emptyText}>No settings configured</Text>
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

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>
                {editingId ? 'Edit Setting' : 'Add Setting'}
              </Text>

              <View style={styles.field}>
                <Text style={styles.label}>Setting Key *</Text>
                <TextInput
                  style={[styles.input, editingId && { backgroundColor: '#ecf0f1', color: '#7f8c8d' }]}
                  value={formData.setting_key}
                  onChangeText={(t) => setFormData({ ...formData, setting_key: t })}
                  editable={!editingId}
                  placeholder="e.g., site_name"
                  autoCapitalize="none"
                />
                {editingId && (
                  <Text style={styles.hint}>Key cannot be changed</Text>
                )}
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Value</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.setting_value}
                  onChangeText={(t) => setFormData({ ...formData, setting_value: t })}
                  placeholder="Value"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={formData.description}
                  onChangeText={(t) => setFormData({ ...formData, description: t })}
                  placeholder="What does this setting do?"
                  multiline
                  numberOfLines={2}
                  textAlignVertical="top"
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
                    <Text style={styles.saveBtnText}>{editingId ? 'Save' : 'Create'}</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  addButton: {
    backgroundColor: '#1a1a2e', padding: 15, margin: 15,
    borderRadius: 10, alignItems: 'center',
  },
  addButtonText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  listContent: { padding: 15, paddingTop: 0 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  cardHeader: { flexDirection: 'row', marginBottom: 10 },
  iconCircle: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: '#e8f4fd',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  iconText: { fontSize: 22 },
  key: { fontSize: 14, fontWeight: 'bold', color: '#2c3e50', fontFamily: 'monospace' },
  value: {
    fontSize: 13, color: '#3498db', marginTop: 4,
    fontWeight: '600', fontFamily: 'monospace',
  },
  desc: { fontSize: 11, color: '#95a5a6', marginTop: 4, fontStyle: 'italic' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  actionText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#7f8c8d' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, maxHeight: '92%',
  },
  modalTitle: {
    fontSize: 20, fontWeight: 'bold', color: '#2c3e50',
    textAlign: 'center', marginBottom: 20,
  },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#f8f9fa', borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: '#e0e0e0', fontSize: 14,
  },
  textArea: { minHeight: 60 },
  hint: { fontSize: 11, color: '#95a5a6', marginTop: 4, fontStyle: 'italic' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#ecf0f1' },
  cancelBtnText: { color: '#7f8c8d', fontWeight: '600' },
  saveBtn: { backgroundColor: '#1a1a2e' },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
});

export default AdminSettingsScreen;