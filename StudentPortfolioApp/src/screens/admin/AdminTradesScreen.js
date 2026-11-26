import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const ICON_OPTIONS = ['💻', '⚡', '🔧', '🪵', '🔥', '🚗', '💇', '🍳', '🧱', '🎨', '📐', '🛠️', '⚙️', '🎓'];

const AdminTradesScreen = () => {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    icon: '🛠️',
    is_active: 1,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const res = await api.adminGetTrades();
      if (Array.isArray(res)) setTrades(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load trades');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));

  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ name: '', code: '', description: '', icon: '🛠️', is_active: 1 });
    setModalVisible(true);
  };

  const openEdit = (trade) => {
    setEditingId(trade.id);
    setFormData({
      name: trade.name || '',
      code: trade.code || '',
      description: trade.description || '',
      icon: trade.icon || '🛠️',
      is_active: trade.is_active == 1 ? 1 : 0,
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name.trim() || !formData.code.trim()) {
      Alert.alert('Error', 'Name and code are required');
      return;
    }
    setSaving(true);
    try {
      const res = editingId
        ? await api.adminUpdateTrade(editingId, formData)
        : await api.adminCreateTrade(formData);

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

  const handleDelete = (trade) => {
    Alert.alert(
      'Delete Trade',
      `Delete "${trade.name}"? ${trade.course_count > 0 ? `WARNING: ${trade.course_count} course(s) use this trade.` : ''}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await api.adminDeleteTrade(trade.id);
              if (res.success) load();
              else Alert.alert('Error', res.error || 'Failed');
            } catch (e) {
              Alert.alert('Error', e.message || 'Cannot delete');
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }) => (
    <View style={[styles.card, item.is_active == 0 && { opacity: 0.6 }]}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>{item.icon || '🛠️'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.code}>{item.code}</Text>
          {item.description && (
            <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
          )}
        </View>
        {item.is_active == 0 && (
          <View style={styles.inactiveBadge}>
            <Text style={styles.inactiveText}>INACTIVE</Text>
          </View>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.course_count}</Text>
          <Text style={styles.statLabel}>Courses</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{item.equipment_count}</Text>
          <Text style={styles.statLabel}>Equipment</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#3498db' }]} onPress={() => openEdit(item)}>
          <Text style={styles.actionText}>✏️ Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#e74c3c' }]} onPress={() => handleDelete(item)}>
          <Text style={styles.actionText}>🗑️ Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.addButton} onPress={openAdd}>
        <Text style={styles.addButtonText}>+ Add Trade Category</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.centered}><ActivityIndicator size="large" color="#1a1a2e" /></View>
      ) : trades.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>🏷️</Text>
          <Text style={styles.emptyText}>No trade categories yet</Text>
        </View>
      ) : (
        <FlatList
          data={trades}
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
              <Text style={styles.modalTitle}>{editingId ? 'Edit Trade' : 'Add Trade'}</Text>

              <View style={styles.field}>
                <Text style={styles.label}>Name *</Text>
                <TextInput style={styles.input} placeholder="e.g., Information Technology" value={formData.name} onChangeText={(t) => setFormData({ ...formData, name: t })} />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Code *</Text>
                <TextInput style={styles.input} placeholder="e.g., IT" value={formData.code} onChangeText={(t) => setFormData({ ...formData, code: t.toUpperCase() })} autoCapitalize="characters" />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Description</Text>
                <TextInput style={[styles.input, styles.textArea]} placeholder="Short description..." value={formData.description} onChangeText={(t) => setFormData({ ...formData, description: t })} multiline numberOfLines={3} textAlignVertical="top" />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Icon</Text>
                <View style={styles.iconGrid}>
                  {ICON_OPTIONS.map((ic) => (
                    <TouchableOpacity
                      key={ic}
                      style={[styles.iconChoice, formData.icon === ic && styles.iconChoiceActive]}
                      onPress={() => setFormData({ ...formData, icon: ic })}
                    >
                      <Text style={styles.iconChoiceText}>{ic}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Status</Text>
                <View style={styles.statusChips}>
                  <TouchableOpacity
                    style={[styles.statusChip, formData.is_active == 1 && { backgroundColor: '#27ae60' }]}
                    onPress={() => setFormData({ ...formData, is_active: 1 })}
                  >
                    <Text style={[styles.statusChipText, formData.is_active == 1 && { color: '#fff' }]}>Active</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.statusChip, formData.is_active == 0 && { backgroundColor: '#95a5a6' }]}
                    onPress={() => setFormData({ ...formData, is_active: 0 })}
                  >
                    <Text style={[styles.statusChipText, formData.is_active == 0 && { color: '#fff' }]}>Inactive</Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setModalVisible(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleSave} disabled={saving}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{editingId ? 'Update' : 'Create'}</Text>}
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
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  addButton: { backgroundColor: '#1a1a2e', padding: 15, margin: 15, borderRadius: 10, alignItems: 'center', elevation: 3 },
  addButtonText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  listContent: { padding: 15, paddingTop: 0 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  cardHeader: { flexDirection: 'row', marginBottom: 12 },
  iconCircle: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e8f4fd', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  iconText: { fontSize: 24 },
  name: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  code: { fontSize: 12, color: '#3498db', fontWeight: '600', marginTop: 2 },
  description: { fontSize: 12, color: '#7f8c8d', marginTop: 4, lineHeight: 16 },
  inactiveBadge: { backgroundColor: '#95a5a6', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignSelf: 'flex-start' },
  inactiveText: { color: '#fff', fontSize: 9, fontWeight: 'bold' },
  statsRow: { flexDirection: 'row', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#f0f0f0', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  statLabel: { fontSize: 11, color: '#95a5a6' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  actionText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { fontSize: 16, color: '#7f8c8d' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '90%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', marginBottom: 20 },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: { backgroundColor: '#f8f9fa', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#e0e0e0', fontSize: 14 },
  textArea: { minHeight: 70 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconChoice: { width: 46, height: 46, borderRadius: 10, backgroundColor: '#f0f0f0', justifyContent: 'center', alignItems: 'center' },
  iconChoiceActive: { backgroundColor: '#1a1a2e' },
  iconChoiceText: { fontSize: 22 },
  statusChips: { flexDirection: 'row', gap: 8 },
  statusChip: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: '#f0f0f0', alignItems: 'center' },
  statusChipText: { fontSize: 13, color: '#2c3e50', fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#ecf0f1' },
  cancelBtnText: { color: '#7f8c8d', fontWeight: '600' },
  saveBtn: { backgroundColor: '#1a1a2e' },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
});

export default AdminTradesScreen;