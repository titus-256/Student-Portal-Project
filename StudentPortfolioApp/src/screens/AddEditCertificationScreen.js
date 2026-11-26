import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import api from '../api/apiService';

const TYPES = ['Trade Test', 'Professional', 'Industry', 'Safety', 'Other'];

const AddEditCertificationScreen = ({ route, navigation }) => {
  const existing = route.params?.certification;
  const isEdit = !!existing;

  const [formData, setFormData] = useState({
    name: '', issuer: '', certification_type: 'Trade Test',
    issue_date: '', expiry_date: '', credential_id: '', credential_url: '', is_verified: false,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existing) {
      setFormData({
        name: existing.name || '',
        issuer: existing.issuer || '',
        certification_type: existing.certification_type || 'Trade Test',
        issue_date: existing.issue_date || '',
        expiry_date: existing.expiry_date || '',
        credential_id: existing.credential_id || '',
        credential_url: existing.credential_url || '',
        is_verified: existing.is_verified == 1,
      });
      navigation.setOptions({ title: 'Edit Certification' });
    } else {
      navigation.setOptions({ title: 'Add Certification' });
    }
  }, [existing]);

  // Basic YYYY-MM-DD check so we don't send garbage dates to the API
  const isValidDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value);

  const handleSubmit = async () => {
    const trimmedName = formData.name.trim();
    if (!trimmedName) { Alert.alert('Error', 'Name is required'); return; }

    if (formData.issue_date.trim() && !isValidDate(formData.issue_date.trim())) {
      Alert.alert('Error', 'Issue Date must be in YYYY-MM-DD format');
      return;
    }
    if (formData.expiry_date.trim() && !isValidDate(formData.expiry_date.trim())) {
      Alert.alert('Error', 'Expiry Date must be in YYYY-MM-DD format');
      return;
    }

    setLoading(true);
    try {
      // Convert blank optional fields to null instead of '' before sending.
      // The API now also guards against '', but sending null from the start
      // avoids relying on that fallback and matches the DB schema directly.
      const toNullable = (v) => {
        const trimmed = typeof v === 'string' ? v.trim() : v;
        return trimmed === '' ? null : trimmed;
      };

      const payload = {
        name: trimmedName,
        issuer: toNullable(formData.issuer),
        certification_type: formData.certification_type || 'Trade Test',
        issue_date: toNullable(formData.issue_date),
        expiry_date: toNullable(formData.expiry_date),
        credential_id: toNullable(formData.credential_id),
        credential_url: toNullable(formData.credential_url),
        is_verified: formData.is_verified ? 1 : 0,
      };

      if (isEdit) {
        payload.student_id = existing.student_id;
      }

      const res = isEdit
        ? await api.updateCertification(existing.id, payload)
        : await api.addCertification(payload);

      if (res.success) {
        Alert.alert('Success', isEdit ? 'Updated!' : 'Added!');
        navigation.goBack();
      } else {
        Alert.alert('Error', res.error || 'Failed');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const u = (k, v) => setFormData((p) => ({ ...p, [k]: v }));

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.field}>
          <Text style={styles.label}>Certification Name *</Text>
          <TextInput style={styles.input} placeholder="e.g., AWS Certified Developer"
            value={formData.name} onChangeText={(t) => u('name', t)} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Issuer</Text>
          <TextInput style={styles.input} placeholder="e.g., Amazon Web Services"
            value={formData.issuer} onChangeText={(t) => u('issuer', t)} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Type</Text>
          <View style={styles.chipRow}>
            {TYPES.map((t) => (
              <TouchableOpacity key={t}
                style={[styles.chip, formData.certification_type === t && styles.chipActive]}
                onPress={() => u('certification_type', t)}>
                <Text style={[styles.chipText, formData.certification_type === t && styles.chipTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.row}>
          <View style={[styles.field, styles.halfField]}>
            <Text style={styles.label}>Issue Date</Text>
            <TextInput style={styles.input} placeholder="YYYY-MM-DD"
              value={formData.issue_date} onChangeText={(t) => u('issue_date', t)} />
          </View>
          <View style={[styles.field, styles.halfField]}>
            <Text style={styles.label}>Expiry Date</Text>
            <TextInput style={styles.input} placeholder="YYYY-MM-DD"
              value={formData.expiry_date} onChangeText={(t) => u('expiry_date', t)} />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Credential ID</Text>
          <TextInput style={styles.input} placeholder="e.g., ABC-123-XYZ"
            value={formData.credential_id} onChangeText={(t) => u('credential_id', t)} />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Credential URL</Text>
          <TextInput style={styles.input} placeholder="https://..."
            value={formData.credential_url} onChangeText={(t) => u('credential_url', t)}
            autoCapitalize="none" keyboardType="url" />
        </View>

        <TouchableOpacity style={styles.checkboxRow} onPress={() => u('is_verified', !formData.is_verified)}>
          <View style={[styles.checkbox, formData.is_verified && styles.checkboxChecked]}>
            {formData.is_verified && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>Mark as verified</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.submitButton} onPress={handleSubmit} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : (
            <Text style={styles.submitButtonText}>{isEdit ? 'Update' : 'Add Certification'}</Text>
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
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 14, borderWidth: 1, borderColor: '#e0e0e0', fontSize: 15 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fff' },
  chipActive: { backgroundColor: '#27ae60', borderColor: '#27ae60' },
  chipText: { fontSize: 13, color: '#7f8c8d', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: '#27ae60', justifyContent: 'center', alignItems: 'center', marginRight: 10 },
  checkboxChecked: { backgroundColor: '#27ae60' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  checkboxLabel: { fontSize: 14, color: '#2c3e50' },
  submitButton: { backgroundColor: '#27ae60', borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 10 },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelButtonText: { color: '#7f8c8d', fontSize: 15, fontWeight: '600' },
});

export default AddEditCertificationScreen;