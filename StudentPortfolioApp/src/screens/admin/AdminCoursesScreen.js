import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator,
  Alert, TextInput, Modal, ScrollView, RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../api/apiService';

const LEVELS = ['Certificate', 'Diploma', 'Advanced Diploma', 'Trade Test'];

const AdminCoursesScreen = () => {
  const [courses, setCourses] = useState([]);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    name: '', code: '', description: '', trade_category_id: '',
    duration_weeks: '', level: 'Certificate', tuition_fee: '', is_active: 1,
  });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [cRes, tRes] = await Promise.all([api.adminGetCourses(), api.adminGetTrades()]);
      if (Array.isArray(cRes)) setCourses(cRes);
      if (Array.isArray(tRes)) setTrades(tRes);
    } catch (e) {
      Alert.alert('Error', 'Failed to load');
    } finally { setLoading(false); setRefreshing(false); }
  };

  useFocusEffect(React.useCallback(() => { load(); }, []));
  const onRefresh = () => { setRefreshing(true); load(); };

  const openAdd = () => {
    setEditingId(null);
    setFormData({ name: '', code: '', description: '', trade_category_id: trades[0]?.id || '', duration_weeks: '', level: 'Certificate', tuition_fee: '', is_active: 1 });
    setModalVisible(true);
  };

  const openEdit = (course) => {
    setEditingId(course.id);
    setFormData({
      name: course.name || '',
      code: course.code || '',
      description: course.description || '',
      trade_category_id: course.trade_category_id,
      duration_weeks: String(course.duration_weeks || ''),
      level: course.level || 'Certificate',
      tuition_fee: String(course.tuition_fee || ''),
      is_active: course.is_active == 1 ? 1 : 0,
    });
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!formData.name || !formData.code || !formData.trade_category_id) {
      Alert.alert('Error', 'Name, code, and trade are required');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        trade_category_id: parseInt(formData.trade_category_id),
        duration_weeks: parseInt(formData.duration_weeks) || 0,
        tuition_fee: parseFloat(formData.tuition_fee) || 0,
      };
      const res = editingId ? await api.adminUpdateCourse(editingId, payload) : await api.adminCreateCourse(payload);
      if (res.success) { setModalVisible(false); load(); }
      else Alert.alert('Error', res.error || 'Failed');
    } catch (e) { Alert.alert('Error', e.message); }
    finally { setSaving(false); }
  };

  const handleDelete = (c) => {
    Alert.alert('Delete Course', `Delete "${c.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try {
          const res = await api.adminDeleteCourse(c.id);
          if (res.success) load();
          else Alert.alert('Error', res.error);
        } catch (e) { Alert.alert('Error', e.message); }
      }},
    ]);
  };

  const renderItem = ({ item }) => (
    <View style={[styles.card, item.is_active == 0 && { opacity: 0.6 }]}>
      <View style={styles.cardHeader}>
        <View style={styles.iconCircle}>
          <Text style={styles.iconText}>{item.trade_icon || '📚'}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>{item.name}</Text>
          <Text style={styles.code}>{item.code} • {item.trade_name}</Text>
          <Text style={styles.levelBadge}>{item.level} • {item.duration_weeks}w • UGX {item.tuition_fee}</Text>
        </View>
      </View>
      {item.description && <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>}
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
        <Text style={styles.addButtonText}>+ Add Course</Text>
      </TouchableOpacity>
      {loading ? <View style={styles.centered}><ActivityIndicator size="large" color="#1a1a2e" /></View>
       : courses.length === 0 ? <View style={styles.centered}><Text style={styles.empty}>No courses yet</Text></View>
       : <FlatList data={courses} renderItem={renderItem} keyExtractor={(i) => i.id.toString()} contentContainerStyle={styles.listContent}
           refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />} />}

      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <Text style={styles.modalTitle}>{editingId ? 'Edit Course' : 'Add Course'}</Text>
              <View style={styles.field}><Text style={styles.label}>Name *</Text>
                <TextInput style={styles.input} value={formData.name} onChangeText={(t) => setFormData({...formData, name: t})} /></View>
              <View style={styles.field}><Text style={styles.label}>Code *</Text>
                <TextInput style={styles.input} value={formData.code} onChangeText={(t) => setFormData({...formData, code: t.toUpperCase()})} autoCapitalize="characters" /></View>
              <View style={styles.field}><Text style={styles.label}>Trade *</Text>
                <View style={styles.chipRow}>
                  {trades.map(t => (
                    <TouchableOpacity key={t.id}
                      style={[styles.chip, formData.trade_category_id === t.id && styles.chipActive]}
                      onPress={() => setFormData({...formData, trade_category_id: t.id})}>
                      <Text style={[styles.chipText, formData.trade_category_id === t.id && { color: '#fff' }]}>{t.icon} {t.name}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.field}><Text style={styles.label}>Level</Text>
                <View style={styles.chipRow}>
                  {LEVELS.map(l => (
                    <TouchableOpacity key={l}
                      style={[styles.chip, formData.level === l && styles.chipActive]}
                      onPress={() => setFormData({...formData, level: l})}>
                      <Text style={[styles.chipText, formData.level === l && { color: '#fff' }]}>{l}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              <View style={styles.row}>
                <View style={[styles.field, { flex: 1 }]}><Text style={styles.label}>Duration (weeks)</Text>
                  <TextInput style={styles.input} value={formData.duration_weeks} onChangeText={(t) => setFormData({...formData, duration_weeks: t})} keyboardType="numeric" /></View>
                <View style={[styles.field, { flex: 1 }]}><Text style={styles.label}>Fee (UGX)</Text>
                  <TextInput style={styles.input} value={formData.tuition_fee} onChangeText={(t) => setFormData({...formData, tuition_fee: t})} keyboardType="numeric" /></View>
              </View>
              <View style={styles.field}><Text style={styles.label}>Description</Text>
                <TextInput style={[styles.input, styles.textArea]} value={formData.description} onChangeText={(t) => setFormData({...formData, description: t})} multiline numberOfLines={3} textAlignVertical="top" /></View>
              <View style={styles.field}><Text style={styles.label}>Status</Text>
                <View style={styles.chipRow}>
                  <TouchableOpacity style={[styles.chip, formData.is_active == 1 && { backgroundColor: '#27ae60', borderColor: '#27ae60' }]} onPress={() => setFormData({...formData, is_active: 1})}>
                    <Text style={[styles.chipText, formData.is_active == 1 && { color: '#fff' }]}>Active</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.chip, formData.is_active == 0 && { backgroundColor: '#95a5a6', borderColor: '#95a5a6' }]} onPress={() => setFormData({...formData, is_active: 0})}>
                    <Text style={[styles.chipText, formData.is_active == 0 && { color: '#fff' }]}>Inactive</Text>
                  </TouchableOpacity>
                </View>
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
  name: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50' },
  code: { fontSize: 12, color: '#3498db', fontWeight: '600', marginTop: 2 },
  levelBadge: { fontSize: 11, color: '#7f8c8d', marginTop: 4 },
  desc: { fontSize: 12, color: '#7f8c8d', marginBottom: 8, lineHeight: 16 },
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
  textArea: { minHeight: 70 },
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

export default AdminCoursesScreen;