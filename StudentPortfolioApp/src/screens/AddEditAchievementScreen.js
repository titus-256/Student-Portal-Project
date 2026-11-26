import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import api from '../api/apiService';

const TYPES = ['Academic', 'Skills Competition', 'Community Service', 'Leadership', 'Innovation', 'Other'];

const AddEditAchievementScreen = ({ route, navigation }) => {
  const existing = route.params?.achievement;
  const isEdit = !!existing;

  const [formData, setFormData] = useState({
    title: '', description: '', achievement_type: 'Academic',
    issuer: '', issue_date: '', is_verified: false,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existing) {
      setFormData({
        title: existing.title || '',
        description: existing.description || '',
        achievement_type: existing.achievement_type || 'Academic',
        issuer: existing.issuer || '',
        issue_date: existing.issue_date || '',
        is_verified: existing.is_verified == 1,
      });
      navigation.setOptions({ title: 'Edit Achievement' });
    } else {
      navigation.setOptions({ title: 'Add Achievement' });
    }
  }, [existing]);

  const handleSubmit = async () => {
    if (!formData.title.trim()) { Alert.alert('Error', 'Title is required'); return; }

    setLoading(true);
    try {
      const payload = { ...formData, is_verified: formData.is_verified ? 1 : 0 };
      const res = isEdit
        ? await api.updateAchievement(existing.id, payload)
        : await api.addAchievement(payload);
      if (res.success) {
        Alert.alert('Success', isEdit ? 'Updated!' : 'Added!');
        navigation.goBack();
      } else {
        Alert.alert('Error', res.error || 'Failed');
      }
    } catch (e) {
      Alert.alert('Error', e.message);
    } finally {
      setLoading(false);
    }
  };

  const u = (k, v) => setFormData((p) => ({ ...p, [k]: v }));

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.field}>
          <Text style={styles.label}>Title *</Text>
          <TextInput style={styles.input} placeholder="e.g., Best Student Award 2024"
            value={formData.title} onChangeText={(t) => u('title', t)} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Type</Text>
          <View style={styles.chipRow}>
            {TYPES.map((t) => (
              <TouchableOpacity key={t}
                style={[styles.chip, formData.achievement_type === t && styles.chipActive]}
                onPress={() => u('achievement_type', t)}>
                <Text style={[styles.chipText, formData.achievement_type === t && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Issuer</Text>
          <TextInput style={styles.input} placeholder="e.g., Gulu University"
            value={formData.issuer} onChangeText={(t) => u('issuer', t)} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Issue Date</Text>
          <TextInput style={styles.input} placeholder="YYYY-MM-DD"
            value={formData.issue_date} onChangeText={(t) => u('issue_date', t)} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput style={[styles.input, styles.textArea]}
            placeholder="Describe your achievement..."
            value={formData.description} onChangeText={(t) => u('description', t)}
            multiline numberOfLines={5} />
        </View>

        <TouchableOpacity style={styles.checkboxRow} onPress={() => u('is_verified', !formData.is_verified)}>
          <View style={[styles.checkbox, formData.is_verified && styles.checkboxChecked]}>
            {formData.is_verified && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>Mark as verified</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : (
            <Text style={styles.submitButtonText}>{isEdit ? 'Update' : 'Add Achievement'}</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { padding: 20 },
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#e0e0e0', fontSize: 15 },
  textArea: { height: 110, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#e67e22', borderColor: '#e67e22' },
  chipText: { fontSize: 13, color: '#7f8c8d', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#e67e22', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  checkboxChecked: { backgroundColor: '#e67e22' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  checkboxLabel: { fontSize: 14, color: '#2c3e50' },
  submitButton: { backgroundColor: '#e67e22', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 10 },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelButtonText: { color: '#7f8c8d', fontSize: 15, fontWeight: '600' },
});

export default AddEditAchievementScreen;