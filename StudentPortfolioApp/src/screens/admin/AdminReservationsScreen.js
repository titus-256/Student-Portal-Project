import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, RefreshControl, ScrollView, Modal, TextInput, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const STATUS_COLORS = {
  Pending: '#f39c12',
  Approved: '#27ae60',
  Denied: '#e74c3c',
  Completed: '#3498db',
  Cancelled: '#95a5a6',
};

const FILTERS = ['', 'Pending', 'Approved', 'Denied', 'Completed', 'Cancelled'];

const AdminReservationsScreen = () => {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selected, setSelected] = useState(null);

  const load = async (f = filter) => {
    try {
      const res = await api.adminGetReservations(f);
      if (Array.isArray(res)) setItems(res);
    } catch (e) { Alert.alert('Error', 'Failed to load'); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const updateStatus = async (reservationId, status) => {
    try {
      const res = await api.adminUpdateReservation(reservationId, { status });
      if (res.success) { setModalVisible(false); load(); }
      else Alert.alert('Error', res.error);
    } catch (e) { Alert.alert('Error', e.message); }
  };

  const handleDelete = (id) => {
    Alert.alert('Delete Reservation', 'Remove permanently?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { const r = await api.adminDeleteReservation(id); if (r.success) load(); else Alert.alert('Error', r.error); }
        catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const formatDate = (s) => {
    if (!s) return 'N/A';
    const d = new Date(s);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => { setSelected(item); setModalVisible(true); }}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>🔧</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.eqName}>{item.equipment_name}</Text>
          <Text style={styles.student}>{item.student_name} • {item.student_id}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[item.status] }]}>
          <Text style={styles.statusText}>{item.status}</Text>
        </View>
      </View>
      <View style={styles.timeRow}>
        <Text style={styles.timeLabel}>🕐 Start</Text>
        <Text style={styles.timeValue}>{formatDate(item.start_time)}</Text>
      </View>
      <View style={styles.timeRow}>
        <Text style={styles.timeLabel}>🕐 End</Text>
        <Text style={styles.timeValue}>{formatDate(item.end_time)}</Text>
      </View>
      {item.purpose && <Text style={styles.purpose} numberOfLines={2}>💬 {item.purpose}</Text>}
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
       : items.length === 0 ? <View style={styles.centered}><Text style={styles.empty}>No reservations</Text></View>
       : <FlatList data={items} renderItem={renderItem} keyExtractor={(i) => i.id.toString()}
           contentContainerStyle={styles.listContent}
           refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>Reservation #{selected?.id}</Text>
              <View style={styles.infoBox}>
                <Text style={styles.infoLabel}>Equipment</Text>
                <Text style={styles.infoValue}>{selected?.equipment_name}</Text>
                <Text style={styles.infoLabel}>Student</Text>
                <Text style={styles.infoValue}>{selected?.student_name} ({selected?.student_id})</Text>
                <Text style={styles.infoLabel}>Start</Text>
                <Text style={styles.infoValue}>{formatDate(selected?.start_time)}</Text>
                <Text style={styles.infoLabel}>End</Text>
                <Text style={styles.infoValue}>{formatDate(selected?.end_time)}</Text>
                {selected?.purpose && <>
                  <Text style={styles.infoLabel}>Purpose</Text>
                  <Text style={styles.infoValue}>{selected.purpose}</Text>
                </>}
              </View>

              <Text style={styles.actionTitle}>Actions</Text>
              <View style={styles.actionGrid}>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#27ae60' }]}
                  onPress={() => updateStatus(selected.id, 'Approved')}>
                  <Text style={styles.actionBtnText}>✅ Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#e74c3c' }]}
                  onPress={() => updateStatus(selected.id, 'Denied')}>
                  <Text style={styles.actionBtnText}>❌ Deny</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#3498db' }]}
                  onPress={() => updateStatus(selected.id, 'Completed')}>
                  <Text style={styles.actionBtnText}>✔️ Complete</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#95a5a6' }]}
                  onPress={() => handleDelete(selected.id)}>
                  <Text style={styles.actionBtnText}>🗑️ Delete</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.closeBtnText}>Close</Text>
              </TouchableOpacity>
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
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  iconCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: '#e8f4fd', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  iconText: { fontSize: 20 },
  eqName: { fontSize: 15, fontWeight: 'bold', color: '#2c3e50' },
  student: { fontSize: 12, color: '#7f8c8d', marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  timeRow: { flexDirection: 'row', paddingVertical: 3 },
  timeLabel: { fontSize: 12, color: '#95a5a6', width: 70 },
  timeValue: { fontSize: 12, color: '#2c3e50', flex: 1, fontWeight: '500' },
  purpose: { fontSize: 12, color: '#7f8c8d', fontStyle: 'italic', marginTop: 6 },
  empty: { fontSize: 16, color: '#7f8c8d' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, maxHeight: '92%' },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', marginBottom: 20 },
  infoBox: { backgroundColor: '#f8f9fa', borderRadius: 10, padding: 14, marginBottom: 16 },
  infoLabel: { fontSize: 11, color: '#95a5a6', marginTop: 8, textTransform: 'uppercase', fontWeight: '600' },
  infoValue: { fontSize: 14, color: '#2c3e50', fontWeight: '500', marginTop: 2 },
  actionTitle: { fontSize: 14, fontWeight: 'bold', color: '#2c3e50', marginBottom: 10 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: { flex: 1, minWidth: '45%', paddingVertical: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  actionBtnText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },
  closeBtn: { marginTop: 16, padding: 14, borderRadius: 10, backgroundColor: '#ecf0f1', alignItems: 'center' },
  closeBtnText: { color: '#7f8c8d', fontWeight: '600' },
});

export default AdminReservationsScreen;