import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, TextInput, Modal, ScrollView, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const TYPES = ['Internship', 'Job Placement', 'Training', 'Sponsorship', 'Equipment Donation'];

const AdminPartnersScreen = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    company_name: '', contact_person: '', contact_email: '', contact_phone: '',
    address: '', industry_sector: '', website: '', partnership_type: 'Internship', is_active: 1,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try { const res = await api.adminGetPartners(); if (Array.isArray(res)) setItems(res); }
    catch (e) { Alert.alert('Error', 'Failed to load'); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ company_name: '', contact_person: '', contact_email: '', contact_phone: '', address: '', industry_sector: '', website: '', partnership_type: 'Internship', is_active: 1 });
    setModalVisible(true);
  };

  const openEdit = (p) => {
    setEditingId(p.id);
    setFormData({
      company_name: p.company_name || '',
      contact_person: p.contact_person || '',
      contact_email: p.contact_email || '',
      contact_phone: p.contact_phone || '',
      address: p.address || '',
      industry_sector: p.industry_sector || '',
      website: p.website || '',
      partnership_type: p.partnership_type || 'Internship',
      is_active: p.is_active == 1 ? 1 : 0,
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.company_name.trim()) { Alert.alert('Error', 'Company name required'); return; }
    setSaving(true);
    try {
      const res = editingId ? await api.adminUpdatePartner(editingId, formData) : await api.adminCreatePartner(formData);
      if (res.success) { setModalVisible(false); load(); }
      else Alert.alert('Error', res.error);
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = (p) => {
    Alert.alert('Delete Partner', `Delete "${p.company_name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { const r = await api.adminDeletePartner(p.id); if (r.success) load(); else Alert.alert('Error', r.error); }
        catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={[styles.card, item.is_active == 0 && { opacity: 0.6 }]}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}><Text style={styles.iconText}>🤝</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.company_name}</Text>
          {item.industry_sector && <Text style={styles.sector}>{item.industry_sector}</Text>}
          {item.contact_person && <Text style={styles.meta}>👤 {item.contact_person}</Text>}
          {item.contact_email && <Text style={styles.meta}>📧 {item.contact_email}</Text>}
        </View>
      </View>
      <View style={styles.badgeRow}>
        <View style={styles.badge}><Text style={styles.badgeText}>{item.partnership_type}</Text></View>
        <View style={styles.badge}><Text style={styles.badgeText}>{item.job_count} jobs</Text></View>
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
        <Text style={styles.addButtonText}>+ Add Partner</Text></TouchableOpacity>
      {loading ? <View style={styles.centered}><ActivityIndicator size="large" color="#1a1a2e" /></View>
       : items.length === 0 ? <View style={styles.centered}><Text style={styles.empty}>No partners yet</Text></View>
       : <FlatList data={items} renderItem={renderItem} keyExtractor={(i) => i.id.toString()}
           contentContainerStyle={styles.listContent}
           refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>{editingId ? 'Edit Partner' : 'Add Partner'}</Text>
              <View style={styles.field}><Text style={styles.label}>Company Name *</Text>
                <TextInput style={styles.input} value={formData.company_name} onChangeText={(t) => setFormData({...formData, company_name: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Contact Person</Text>
                <TextInput style={styles.input} value={formData.contact_person} onChangeText={(t) => setFormData({...formData, contact_person: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Contact Email</Text>
                <TextInput style={styles.input} value={formData.contact_email} onChangeText={(t) => setFormData({...formData, contact_email: t})} keyboardType="email-address" autoCapitalize="none" /></View>
              <View style={styles.field}><Text style={styles.label}>Contact Phone</Text>
                <TextInput style={styles.input} value={formData.contact_phone} onChangeText={(t) => setFormData({...formData, contact_phone: t})} keyboardType="phone-pad" /></View>
              <View style={styles.field}><Text style={styles.label}>Industry Sector</Text>
                <TextInput style={styles.input} value={formData.industry_sector} onChangeText={(t) => setFormData({...formData, industry_sector: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Website</Text>
                <TextInput style={styles.input} value={formData.website} onChangeText={(t) => setFormData({...formData, website: t})} autoCapitalize="none" keyboardType="url" /></View>
              <View style={styles.field}><Text style={styles.label}>Address</Text>
                <TextInput style={[styles.input, styles.textArea]} value={formData.address} onChangeText={(t) => setFormData({...formData, address: t})} multiline numberOfLines={2} textAlignVertical="top" /></View>
              <View style={styles.field}><Text style={styles.label}>Partnership Type</Text>
                <View style={styles.chipRow}>{TYPES.map(t => (
                  <TouchableOpacity key={t} style={[styles.chip, formData.partnership_type === t && styles.chipActive]}
                    onPress={() => setFormData({...formData, partnership_type: t})}>
                    <Text style={[styles.chipText, formData.partnership_type === t && { color: '#fff' }]}>{t}</Text>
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
  sector: { fontSize: 12, color: '#3498db', fontWeight: '600', marginTop: 2 },
  meta: { fontSize: 11, color: '#7f8c8d', marginTop: 3 },
  badgeRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, backgroundColor: '#ecf0f1' },
  badgeText: { fontSize: 10, color: '#2c3e50', fontWeight: '600' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  actionBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  actionText: { color: '#fff', fontSize: 13, fontWeight: '600' },
  empty: { fontSize: 16, color: '#7f8c8d' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '92%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', marginBottom: 20 },
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: { backgroundColor: '#f8f9fa', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#e0e0e0', fontSize: 14 },
  textArea: { minHeight: 60 },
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

export default AdminPartnersScreen;