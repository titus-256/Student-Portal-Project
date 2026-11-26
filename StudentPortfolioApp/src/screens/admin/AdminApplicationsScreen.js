import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, RefreshControl, ScrollView, Modal, TextInput,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const STATUS_COLORS = {
  Pending: '#f39c12',
  Reviewing: '#3498db',
  Shortlisted: '#9b59b6',
  Interview: '#e67e22',
  Accepted: '#27ae60',
  Rejected: '#e74c3c',
};

const STATUSES = ['Pending', 'Reviewing', 'Shortlisted', 'Interview', 'Accepted', 'Rejected'];
const FILTERS = ['', 'Pending', 'Reviewing', 'Shortlisted', 'Interview', 'Accepted', 'Rejected'];

const AdminApplicationsScreen = () => {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selected, setSelected] = useState(null);
  const [updateForm, setUpdateForm] = useState({ status: '', interview_date: '', feedback: '' });
  const [saving, setSaving] = useState(false);

  const load = async (f = filter) => {
    try { const res = await api.adminGetApplications(f); if (Array.isArray(res)) setItems(res); }
    catch (e) { Alert.alert('Error', 'Failed to load'); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const openDetail = (app) => {
    setSelected(app);
    setUpdateForm({
      status: app.status || 'Pending',
      interview_date: app.interview_date || '',
      feedback: app.feedback || '',
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        status: updateForm.status,
        feedback: updateForm.feedback || null,
        interview_date: updateForm.interview_date || null,
      };
      const res = await api.adminUpdateApplication(selected.id, payload);
      if (res.success) { setModalVisible(false); load(); }
      else Alert.alert('Error', res.error);
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = () => {
    Alert.alert('Delete Application', 'Remove permanently?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { const r = await api.adminDeleteApplication(selected.id); if (r.success) { setModalVisible(false); load(); } else Alert.alert('Error', r.error); }
        catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => openDetail(item)}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}><Text style={styles.iconText}>📋</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={styles.jobTitle}>{item.job_title}</Text>
          <Text style={styles.partner}>{item.partner_name}</Text>
          <Text style={styles.student}>👤 {item.student_name} • {item.student_id}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity key={f || 'all'} style={[styles.filterChip, filter === f && styles.filterChipActive]}
            onPress={() => { setFilter(f); setLoading(true); load(f); }}>
            <Text style={[styles.filterText, filter === f && { color: '#fff' }]}>{f || 'All'}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? <View style={styles.centered}><ActivityIndicator size="large" color="#1a1a2e" /></View>
       : items.length === 0 ? <View style={styles.centered}><Text style={styles.empty}>No applications</Text></View>
       : <FlatList data={items} renderItem={renderItem} keyExtractor={(i) => i.id.toString()}
           contentContainerStyle={styles.listContent}
           refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>Application #{selected?.id}</Text>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Job</Text>
                <Text style={styles.infoValue}>{selected?.job_title}</Text>
                <Text style={styles.infoLabel}>Company</Text>
                <Text style={styles.infoValue}>{selected?.partner_name}</Text>
                <Text style={styles.infoLabel}>Student</Text>
                <Text style={styles.infoValue}>{selected?.student_name} ({selected?.student_id})</Text>
                {selected?.cover_letter && <>
                  <Text style={styles.infoLabel}>Cover Letter</Text>
                  <Text style={styles.infoValue}>{selected.cover_letter}</Text>
                </>}
                {selected?.resume_url && <>
                  <Text style={styles.infoLabel}>Resume URL</Text>
                  <Text style={styles.infoValue}>{selected.resume_url}</Text>
                </>}
              </View>

              <Text style={styles.fieldLabel}>Update Status</Text>
              <View style={styles.chipRow}>
                {STATUSES.map(s => (
                  <TouchableOpacity key={s} style={[styles.chip, updateForm.status === s && { backgroundColor: STATUS_COLORS[s], borderColor: STATUS_COLORS[s] }]}
                    onPress={() => setUpdateForm({...updateForm, status: s})}>
                    <Text style={[styles.chipText, updateForm.status === s && { color: '#fff' }]}>{s}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Interview Date (optional)</Text>
              <TextInput style={styles.input} value={updateForm.interview_date} onChangeText={(t) => setUpdateForm({...updateForm, interview_date: t})} placeholder="YYYY-MM-DD HH:MM:SS" />

              <Text style={styles.fieldLabel}>Feedback / Notes</Text>
              <TextInput style={[styles.input, { minHeight: 80 }]} value={updateForm.feedback} onChangeText={(t) => setUpdateForm({...updateForm, feedback: t})} multiline numberOfLines={4} textAlignVertical="top" />

              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalBtn, { backgroundColor: '#e74c3c' }]} onPress={handleDelete}>
                  <Text style={styles.saveBtnText}>🗑️ Delete</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleSave} disabled={saving}>
                  {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>💾 Save</Text>}
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.closeBtnText}>Close</Text></TouchableOpacity>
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
  filterScroll: { paddingHorizontal: 15, maxHeight: 50, paddingVertical: 10 },
  filterRow: { gap: 8, alignItems: 'center' },
  filterChip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#e0e0e0' },
  filterChipActive: { backgroundColor: '#1a1a2e', borderColor: '#1a1a2e' },
  filterText: { fontSize: 12, color: '#7f8c8d', fontWeight: '600' },
  listContent: { padding: 15 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, elevation: 2 },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  iconCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#e8f4fd', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  iconText: { fontSize: 20 },
  jobTitle: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50' },
  partner: { fontSize: 12, color: '#3498db', fontWeight: '600', marginTop: 2 },
  student: { fontSize: 11, color: '#7f8c8d', marginTop: 3 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  empty: { fontSize: 16, color: '#7f8c8d' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '92%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', marginBottom: 16 },
  infoBox: { backgroundColor: '#f8f9fa', borderRadius: 10, padding: 14, marginBottom: 16 },
  infoLabel: { fontSize: 11, color: '#95a5a6', marginTop: 8, textTransform: 'uppercase', fontWeight: '600' },
  infoValue: { fontSize: 14, color: '#2c3e50', fontWeight: '500', marginTop: 2 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginTop: 12, marginBottom: 6 },
  input: { backgroundColor: '#f8f9fa', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: '#e0e0e0', fontSize: 14 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 14, backgroundColor: '#f0f0f0', borderWidth: 1, borderColor: '#f0f0f0' },
  chipText: { fontSize: 12, color: '#2c3e50', fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 16 },
  modalBtn: { flex: 1, paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  saveBtn: { backgroundColor: '#1a1a2e' },
  saveBtnText: { color: '#fff', fontWeight: 'bold' },
  closeBtn: { marginTop: 10, padding: 14, borderRadius: 10, backgroundColor: '#ecf0f1', alignItems: 'center' },
  closeBtnText: { color: '#7f8c8d', fontWeight: '600' },
});

export default AdminApplicationsScreen;