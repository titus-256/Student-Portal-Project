import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, TextInput, Modal, ScrollView, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const CONDITIONS = ['Excellent', 'Good', 'Fair', 'Poor', 'Needs Repair'];
const STATUSES = ['Available', 'In Use', 'Under Repair', 'Reserved'];

const AdminEquipmentScreen = () => {
  const [items, setItems] = useState([]);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '', model: '', serial_number: '', location: '',
    trade_category_id: '', condition: 'Good', status: 'Available', is_active: 1,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [eRes, tRes] = await Promise.all([api.adminGetEquipment(), api.adminGetTrades()]);
      if (Array.isArray(eRes)) setItems(eRes);
      if (Array.isArray(tRes)) setTrades(tRes);
    } catch (e) { Alert.alert('Error', 'Failed to load'); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ name: '', model: '', serial_number: '', location: '', trade_category_id: trades[0]?.id || '', condition: 'Good', status: 'Available', is_active: 1 });
    setModalVisible(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setFormData({
      name: item.name || '',
      model: item.model || '',
      serial_number: item.serial_number || '',
      location: item.location || '',
      trade_category_id: item.trade_category_id,
      condition: item.condition || 'Good',
      status: item.status || 'Available',
      is_active: item.is_active == 1 ? 1 : 0,
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.trade_category_id) {
      Alert.alert('Error', 'Name and trade are required'); return;
    }
    setSaving(true);
    try {
      const payload = { ...formData, trade_category_id: parseInt(formData.trade_category_id) };
      const res = editingId ? await api.adminUpdateEquipment(editingId, payload) : await api.adminCreateEquipment(payload);
      if (res.success) { setModalVisible(false); load(); }
      else Alert.alert('Error', res.error);
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = (item) => {
    Alert.alert('Delete Equipment', `Delete "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { const r = await api.adminDeleteEquipment(item.id); if (r.success) load(); else Alert.alert('Error', r.error); }
        catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const getStatusColor = (s) => ({ Available: '#27ae60', 'In Use': '#e67e22', 'Under Repair': '#e74c3c', Reserved: '#9b59b6' }[s] || '#95a5a6');

  const renderItem = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>{item.trade_icon || '🔧'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.sub}>{item.model || 'No model'} • {item.trade_name}</Text>
          {item.location && <Text style={styles.loc}>📍 {item.location}</Text>}
        </View>
      </View>
      <View style={styles.badgeRow}>
        <View style={[styles.badge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.badgeText}>{item.status}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: '#ecf0f1' }]}>
          <Text style={[styles.badgeText, { color: '#2c3e50' }]}>{item.condition}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#3498db' }]} onPress={() => openEdit(item)}>
          <Text style={styles.actionText}>✏️ Edit</Text></TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#e74c3c' }]} onPress={() => handleDelete(item)}>
          <Text style={styles.actionText}>🗑️ Delete</Text></TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <TouchableOpacity style={styles.addButton} onPress={openAdd}>
        <Text style={styles.addButtonText}>+ Add Equipment</Text></TouchableOpacity>
      {loading ? <View style={styles.centered}><ActivityIndicator size="large" color="#1a1a2e" /></View>
       : items.length === 0 ? <View style={styles.centered}><Text style={styles.empty}>No equipment yet</Text></View>
       : <FlatList data={items} renderItem={renderItem} keyExtractor={(i) => i.id.toString()} contentContainerStyle={styles.listContent}
           refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>{editingId ? 'Edit Equipment' : 'Add Equipment'}</Text>
              <View style={styles.field}><Text style={styles.label}>Name *</Text>
                <TextInput style={styles.input} value={formData.name} onChangeText={(t) => setFormData({...formData, name: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Trade *</Text>
                <View style={styles.chipRow}>{trades.map(t => (
                  <TouchableOpacity key={t.id} style={[styles.chip, formData.trade_category_id === t.id && styles.chipActive]}
                    onPress={() => setFormData({...formData, trade_category_id: t.id})}>
                    <Text style={[styles.chipText, formData.trade_category_id === t.id && { color: '#fff' }]}>{t.icon} {t.name}</Text>
                  </TouchableOpacity>))}</View>
              </View>
              <View style={styles.row}>
                <View style={[styles.field, { flex: 1 }]}><Text style={styles.label}>Model</Text>
                  <TextInput style={styles.input} value={formData.model} onChangeText={(t) => setFormData({...formData, model: t})} /></View>
                <View style={[styles.field, { flex: 1 }]}><Text style={styles.label}>Serial No.</Text>
                  <TextInput style={styles.input} value={formData.serial_number} onChangeText={(t) => setFormData({...formData, serial_number: t})} /></View>
              </View>
              <View style={styles.field}><Text style={styles.label}>Location</Text>
                <TextInput style={styles.input} value={formData.location} onChangeText={(t) => setFormData({...formData, location: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Condition</Text>
                <View style={styles.chipRow}>{CONDITIONS.map(c => (
                  <TouchableOpacity key={c} style={[styles.chip, formData.condition === c && styles.chipActive]}
                    onPress={() => setFormData({...formData, condition: c})}>
                    <Text style={[styles.chipText, formData.condition === c && { color: '#fff' }]}>{c}</Text>
                  </TouchableOpacity>))}</View>
              </View>
              <View style={styles.field}><Text style={styles.label}>Status</Text>
                <View style={styles.chipRow}>{STATUSES.map(s => (
                  <TouchableOpacity key={s} style={[styles.chip, formData.status === s && styles.chipActive]}
                    onPress={() => setFormData({...formData, status: s})}>
                    <Text style={[styles.chipText, formData.status === s && { color: '#fff' }]}>{s}</Text>
                  </TouchableOpacity>))}</View>
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setModalVisible(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text></TouchableOpacity>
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
  addButton: { backgroundColor: '#1a1a2e', padding: 15, margin: 15, borderRadius: 10, alignItems: 'center' },
  addButtonText: { color: '#fff', fontSize: 15, fontWeight: 'bold' },
  listContent: { padding: 15, paddingTop: 0 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  cardHeader: { flexDirection: 'row', marginBottom: 10 },
  iconCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#e8f4fd', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  iconText: { fontSize: 22 },
  name: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50' },
  sub: { fontSize: 12, color: '#7f8c8d', marginTop: 2 },
  loc: { fontSize: 12, color: '#95a5a6', marginTop: 2 },
  badgeRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  actionText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  empty: { fontSize: 16, color: '#7f8c8d' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '92%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', marginBottom: 20 },
  field: { marginBottom: 14 },
  row: { flexDirection: 'row', gap: 10 },
  label: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: { backgroundColor: '#f8f9fa', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#e0e0e0', fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#f0f0f0' },
  chipActive: { backgroundColor: '#1a1a2e', borderColor: '#1a1a2e' },
  chipText: { fontSize: 12, color: '#2c3e50', fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#ecf0f1' },
  cancelBtnText: { color: '#7f8c8d', fontWeight: '600' },
  saveBtn: { backgroundColor: '#1a1a2e' },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
});

export default AdminEquipmentScreen;