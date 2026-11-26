import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, TextInput, Modal, ScrollView, RefreshControl, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const EMPLOYMENT_TYPES = ['Full-time', 'Part-time', 'Internship', 'Apprenticeship', 'Contract'];

const AdminJobsScreen = () => {
  const [items, setItems] = useState([]);
  const [partners, setPartners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '', description: '', requirements: '', location: '',
    industry_partner_id: '', employment_type: 'Internship', salary_range: '',
    application_deadline: '', is_active: 1,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [jRes, pRes] = await Promise.all([api.adminGetJobs(), api.adminGetPartners()]);
      if (Array.isArray(jRes)) setItems(jRes);
      if (Array.isArray(pRes)) setPartners(pRes);
    } catch (e) { Alert.alert('Error', 'Failed to load'); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ title: '', description: '', requirements: '', location: '', industry_partner_id: partners[0]?.id || '', employment_type: 'Internship', salary_range: '', application_deadline: '', is_active: 1 });
    setModalVisible(true);
  };

  const openEdit = (job) => {
    setEditingId(job.id);
    setFormData({
      title: job.title || '',
      description: job.description || '',
      requirements: job.requirements || '',
      location: job.location || '',
      industry_partner_id: job.industry_partner_id,
      employment_type: job.employment_type || 'Internship',
      salary_range: job.salary_range || '',
      application_deadline: job.application_deadline || '',
      is_active: job.is_active == 1 ? 1 : 0,
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.title || !formData.industry_partner_id) { Alert.alert('Error', 'Title and partner required'); return; }
    setSaving(true);
    try {
      const payload = { ...formData, industry_partner_id: parseInt(formData.industry_partner_id) };
      const res = editingId ? await api.adminUpdateJob(editingId, payload) : await api.adminCreateJob(payload);
      if (res.success) { setModalVisible(false); load(); } else Alert.alert('Error', res.error);
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = (j) => {
    Alert.alert('Delete Job', `Delete "${j.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { const r = await api.adminDeleteJob(j.id); if (r.success) load(); else Alert.alert('Error', r.error); }
        catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={[styles.card, item.is_active == 0 && { opacity: 0.6 }]}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}><Text style={styles.iconText}>💼</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.partner}>{item.partner_name}</Text>
          {item.location && <Text style={styles.meta}>📍 {item.location}</Text>}
        </View>
      </View>
      <View style={styles.badgeRow}>
        <View style={styles.badge}><Text style={styles.badgeText}>{item.employment_type}</Text></View>
        <View style={[styles.badge, { backgroundColor: '#3498db' }]}>
          <Text style={[styles.badgeText, { color: '#fff' }]}>{item.application_count} apps</Text>
        </View>
        {item.is_active == 0 && <View style={[styles.badge, { backgroundColor: '#95a5a6' }]}>
          <Text style={[styles.badgeText, { color: '#fff' }]}>INACTIVE</Text>
        </View>}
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
        <Text style={styles.addButtonText}>+ Post New Job</Text></TouchableOpacity>
      {loading ? <View style={styles.centered}><ActivityIndicator size="large" color="#1a1a2e" /></View>
       : items.length === 0 ? <View style={styles.centered}><Text style={styles.empty}>No jobs posted yet</Text></View>
       : <FlatList data={items} renderItem={renderItem} keyExtractor={(i) => i.id.toString()}
           contentContainerStyle={styles.listContent}
           refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>{editingId ? 'Edit Job' : 'Post New Job'}</Text>
              <View style={styles.field}><Text style={styles.label}>Title *</Text>
                <TextInput style={styles.input} value={formData.title} onChangeText={(t) => setFormData({...formData, title: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Partner *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.chipRow}>{partners.map(p => (
                    <TouchableOpacity key={p.id} style={[styles.chip, formData.industry_partner_id === p.id && styles.chipActive]}
                      onPress={() => setFormData({...formData, industry_partner_id: p.id})}>
                      <Text style={[styles.chipText, formData.industry_partner_id === p.id && { color: '#fff' }]}>{p.company_name}</Text>
                    </TouchableOpacity>))}</View>
                </ScrollView>
              </View>
              <View style={styles.field}><Text style={styles.label}>Employment Type</Text>
                <View style={styles.chipRow}>{EMPLOYMENT_TYPES.map(t => (
                  <TouchableOpacity key={t} style={[styles.chip, formData.employment_type === t && styles.chipActive]}
                    onPress={() => setFormData({...formData, employment_type: t})}>
                    <Text style={[styles.chipText, formData.employment_type === t && { color: '#fff' }]}>{t}</Text>
                  </TouchableOpacity>))}</View>
              </View>
              <View style={styles.field}><Text style={styles.label}>Location</Text>
                <TextInput style={styles.input} value={formData.location} onChangeText={(t) => setFormData({...formData, location: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Salary Range</Text>
                <TextInput style={styles.input} value={formData.salary_range} onChangeText={(t) => setFormData({...formData, salary_range: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Application Deadline</Text>
                <TextInput style={styles.input} value={formData.application_deadline} onChangeText={(t) => setFormData({...formData, application_deadline: t})} placeholder="YYYY-MM-DD" /></View>
              <View style={styles.field}><Text style={styles.label}>Description</Text>
                <TextInput style={[styles.input, styles.textArea]} value={formData.description} onChangeText={(t) => setFormData({...formData, description: t})} multiline numberOfLines={4} textAlignVertical="top" /></View>
              <View style={styles.field}><Text style={styles.label}>Requirements</Text>
                <TextInput style={[styles.input, styles.textArea]} value={formData.requirements} onChangeText={(t) => setFormData({...formData, requirements: t})} multiline numberOfLines={3} textAlignVertical="top" /></View>
              <View style={styles.field}><Text style={styles.label}>Status</Text>
                <View style={styles.chipRow}>
                  <TouchableOpacity style={[styles.chip, formData.is_active == 1 && { backgroundColor: '#27ae60', borderColor: '#27ae60' }]} onPress={() => setFormData({...formData, is_active: 1})}>
                    <Text style={[styles.chipText, formData.is_active == 1 && { color: '#fff' }]}>Active</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.chip, formData.is_active == 0 && { backgroundColor: '#95a5a6', borderColor: '#95a5a6' }]} onPress={() => setFormData({...formData, is_active: 0})}>
                    <Text style={[styles.chipText, formData.is_active == 0 && { color: '#fff' }]}>Inactive</Text></TouchableOpacity>
                </View>
              </View>
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setModalVisible(false)}>
                  <Text style={styles.cancelBtnText}>Cancel</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleSave} disabled={saving}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{editingId ? 'Update' : 'Post'}</Text>}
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
  title: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50' },
  partner: { fontSize: 12, color: '#3498db', fontWeight: '600', marginTop: 2 },
  meta: { fontSize: 11, color: '#7f8c8d', marginTop: 3 },
  badgeRow: { flexDirection: 'row', gap: 6, marginBottom: 8, flexWrap: 'wrap' },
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
  textArea: { minHeight: 80 },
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

export default AdminJobsScreen;