import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// VOCATIONAL OPTIONS
// ─────────────────────────────────────────────
const QUALIFICATION_TYPES = [
  { value: 'Certificate', icon: '📜', label: 'Certificate' },
  { value: 'Diploma', icon: '📗', label: 'Diploma' },
  { value: 'Advanced Diploma', icon: '📘', label: 'Advanced Diploma' },
  { value: 'Trade Test', icon: '🎖️', label: 'Trade Test' },
  { value: 'Apprenticeship', icon: '👨‍🏭', label: 'Apprenticeship' },
  { value: 'Industrial Attachment', icon: '🏢', label: 'Attachment' },
];

const VOCATIONAL_LEVELS = [
  { value: 'Level 1', label: 'Level 1' },
  { value: 'Level 2', label: 'Level 2' },
  { value: 'Level 3', label: 'Level 3' },
];

const TRADE_TEST_GRADES = [
  { value: 'Grade 1', label: 'Grade 1' },
  { value: 'Grade 2', label: 'Grade 2' },
  { value: 'Grade 3', label: 'Grade 3' },
];

const GRADES = [
  { value: 'Distinction', color: '#27ae60' },
  { value: 'Credit', color: '#3498db' },
  { value: 'Pass', color: '#f39c12' },
  { value: 'Fail', color: '#e74c3c' },
];

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const AddEditEducationScreen = ({ route, navigation }) => {
  const existing = route.params?.education;
  const isEdit = !!existing;

  const [formData, setFormData] = useState({
    qualification_type: 'Certificate',
    institution: '',
    degree: '',
    field_of_study: '',
    level: '',
    trade_test_grade: '',
    grade: '',
    supervisor: '',
    start_date: '',
    end_date: '',
    location: '',
    is_current: false,
    notes: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existing) {
      // Parse existing description for vocational fields
      const desc = existing.description || '';
      const levelMatch = desc.match(/Level[:\s]+([^\n•]+)/i);
      const testMatch = desc.match(/Trade\s*Test[:\s]+([^\n•]+)/i);
      const supMatch = desc.match(/Supervisor[:\s]+([^\n•]+)/i);

      setFormData({
        qualification_type: 'Certificate', // Will be inferred from degree
        institution: existing.institution || '',
        degree: existing.degree || '',
        field_of_study: existing.field_of_study || '',
        level: levelMatch ? levelMatch[1].trim() : '',
        trade_test_grade: testMatch ? testMatch[1].trim() : '',
        grade: existing.grade || '',
        supervisor: supMatch ? supMatch[1].trim() : '',
        start_date: existing.start_date || '',
        end_date: existing.end_date || '',
        location: existing.location || '',
        is_current: existing.is_current == 1,
        notes: desc.replace(/Level[:\s]+[^\n•]+/i, '').replace(/Trade\s*Test[:\s]+[^\n•]+/i, '').replace(/Supervisor[:\s]+[^\n•]+/i, '').trim(),
      });
      navigation.setOptions({ title: 'Edit Qualification' });
    } else {
      navigation.setOptions({ title: 'Add Qualification' });
    }
  }, [existing]);

  const update = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async () => {
    // Validation
    if (!formData.institution.trim()) {
      Alert.alert('Error', 'Training provider is required');
      return;
    }
    if (!formData.degree.trim()) {
      Alert.alert('Error', 'Qualification name is required');
      return;
    }
    if (formData.degree.trim().length < 3) {
      Alert.alert('Error', 'Qualification name is too short');
      return;
    }

    if (formData.start_date && !/^\d{4}-\d{2}-\d{2}$/.test(formData.start_date)) {
      Alert.alert('Error', 'Start date must be YYYY-MM-DD');
      return;
    }
    if (formData.end_date && !/^\d{4}-\d{2}-\d{2}$/.test(formData.end_date) && !formData.is_current) {
      Alert.alert('Error', 'End date must be YYYY-MM-DD');
      return;
    }

    setLoading(true);
    try {
      // Build description with structured vocational info
      const descriptionParts = [];
      if (formData.level) descriptionParts.push(`Level: ${formData.level}`);
      if (formData.trade_test_grade) descriptionParts.push(`Trade Test: ${formData.trade_test_grade}`);
      if (formData.supervisor) descriptionParts.push(`Supervisor: ${formData.supervisor}`);
      if (formData.notes.trim()) descriptionParts.push(formData.notes.trim());

      const payload = {
        institution: formData.institution.trim(),
        degree: formData.degree.trim(),
        field_of_study: formData.field_of_study.trim(),
        start_date: formData.start_date || null,
        end_date: formData.is_current ? null : (formData.end_date || null),
        grade: formData.grade,
        location: formData.location.trim(),
        is_current: formData.is_current ? 1 : 0,
        description: descriptionParts.join('\n'),
      };

      const response = isEdit
        ? await api.updateEducation(existing.id, payload)
        : await api.addEducation(payload);

      if (response.success) {
        Alert.alert('Success', isEdit ? 'Qualification updated!' : 'Qualification added!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('Error', response.error || 'Failed to save');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {/* Qualification Type */}
        <View style={styles.field}>
          <Text style={styles.label}>Qualification Type</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {QUALIFICATION_TYPES.map((q) => (
              <TouchableOpacity
                key={q.value}
                style={[
                  styles.chip,
                  formData.qualification_type === q.value && styles.chipActive,
                ]}
                onPress={() => update('qualification_type', q.value)}
              >
                <Text style={styles.chipIcon}>{q.icon}</Text>
                <Text style={[styles.chipText, formData.qualification_type === q.value && styles.chipTextActive]}>
                  {q.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Institution */}
        <View style={styles.field}>
          <Text style={styles.label}>Training Provider *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., SmearView Vocational School"
            placeholderTextColor="#999"
            value={formData.institution}
            onChangeText={(t) => update('institution', t)}
            maxLength={200}
          />
          <Text style={styles.hint}>{formData.institution.length}/200</Text>
        </View>

        {/* Qualification Name */}
        <View style={styles.field}>
          <Text style={styles.label}>Qualification Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Certificate in Welding, Trade Test Grade 1"
            placeholderTextColor="#999"
            value={formData.degree}
            onChangeText={(t) => update('degree', t)}
            maxLength={100}
          />
        </View>

        {/* Trade */}
        <View style={styles.field}>
          <Text style={styles.label}>Trade / Specialization</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Welding, Plumbing, Information Technology"
            placeholderTextColor="#999"
            value={formData.field_of_study}
            onChangeText={(t) => update('field_of_study', t)}
            maxLength={100}
          />
        </View>

        {/* Level */}
        <View style={styles.field}>
          <Text style={styles.label}>Training Level (if applicable)</Text>
          <View style={styles.chipRow}>
            {VOCATIONAL_LEVELS.map((l) => (
              <TouchableOpacity
                key={l.value}
                style={[styles.smallChip, formData.level === l.value && styles.chipActive]}
                onPress={() => update('level', formData.level === l.value ? '' : l.value)}
              >
                <Text style={[styles.smallChipText, formData.level === l.value && styles.chipTextActive]}>
                  {l.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Trade Test Grade */}
        <View style={styles.field}>
          <Text style={styles.label}>Trade Test Grade (if applicable)</Text>
          <View style={styles.chipRow}>
            {TRADE_TEST_GRADES.map((g) => (
              <TouchableOpacity
                key={g.value}
                style={[styles.smallChip, formData.trade_test_grade === g.value && styles.chipActive]}
                onPress={() => update('trade_test_grade', formData.trade_test_grade === g.value ? '' : g.value)}
              >
                <Text style={[styles.smallChipText, formData.trade_test_grade === g.value && styles.chipTextActive]}>
                  {g.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Dates */}
        <View style={styles.row}>
          <View style={[styles.field, styles.halfField]}>
            <Text style={styles.label}>Start Date</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#999"
              value={formData.start_date}
              onChangeText={(t) => update('start_date', t)}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </View>
          <View style={[styles.field, styles.halfField]}>
            <Text style={styles.label}>End Date</Text>
            <TextInput
              style={[styles.input, formData.is_current && styles.inputDisabled]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#999"
              value={formData.end_date}
              onChangeText={(t) => update('end_date', t)}
              editable={!formData.is_current}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
            />
          </View>
        </View>

        {/* Is Current */}
        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => {
            update('is_current', !formData.is_current);
            if (!formData.is_current) update('end_date', '');
          }}
        >
          <View style={[styles.checkbox, formData.is_current && styles.checkboxChecked]}>
            {formData.is_current && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>🎓 I am currently taking this training</Text>
        </TouchableOpacity>

        {/* Grade */}
        <View style={styles.field}>
          <Text style={styles.label}>Overall Grade</Text>
          <View style={styles.chipRow}>
            {GRADES.map((g) => (
              <TouchableOpacity
                key={g.value}
                style={[
                  styles.smallChip,
                  formData.grade === g.value && { backgroundColor: g.color, borderColor: g.color },
                ]}
                onPress={() => update('grade', formData.grade === g.value ? '' : g.value)}
              >
                <Text style={[styles.smallChipText, formData.grade === g.value && styles.chipTextActive]}>
                  {g.value}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Supervisor */}
        <View style={styles.field}>
          <Text style={styles.label}>Supervisor / Instructor</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Mr. John Okello"
            placeholderTextColor="#999"
            value={formData.supervisor}
            onChangeText={(t) => update('supervisor', t)}
            maxLength={100}
          />
        </View>

        {/* Location */}
        <View style={styles.field}>
          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Gulu, Uganda"
            placeholderTextColor="#999"
            value={formData.location}
            onChangeText={(t) => update('location', t)}
            maxLength={255}
          />
        </View>

        {/* Notes */}
        <View style={styles.field}>
          <Text style={styles.label}>Additional Notes</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="e.g., Completed 6 months practical training at Gulu Welding Workshop. Certified by UNEB."
            placeholderTextColor="#999"
            value={formData.notes}
            onChangeText={(t) => update('notes', t)}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            maxLength={500}
          />
          <Text style={styles.hint}>{formData.notes.length}/500</Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitButton, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>
              {isEdit ? 'Update Qualification' : '+ Add Qualification'}
            </Text>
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
  scrollContainer: { padding: 20, paddingBottom: 40 },
  field: { marginBottom: 16 },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: '#e0e0e0', fontSize: 15, color: '#2c3e50',
  },
  inputDisabled: { backgroundColor: '#f0f0f0', color: '#999' },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  hint: { fontSize: 11, color: '#95a5a6', textAlign: 'right', marginTop: 4 },

  // Chips
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 12, paddingVertical: 8,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1, borderColor: '#e0e0e0',
  },
  chipActive: { backgroundColor: '#3498db', borderColor: '#3498db' },
  chipIcon: { fontSize: 14 },
  chipText: { fontSize: 13, color: '#7f8c8d', fontWeight: '600' },
  chipTextActive: { color: '#fff' },

  smallChip: {
    paddingHorizontal: 14, paddingVertical: 8,
    backgroundColor: '#fff', borderRadius: 20,
    borderWidth: 1, borderColor: '#e0e0e0',
  },
  smallChipText: { fontSize: 13, color: '#7f8c8d', fontWeight: '600' },

  // Checkbox
  checkboxRow: {
    flexDirection: 'row', alignItems: 'center', marginBottom: 16, paddingVertical: 8,
  },
  checkbox: {
    width: 24, height: 24, borderRadius: 6, borderWidth: 2,
    borderColor: '#3498db', justifyContent: 'center',
    alignItems: 'center', marginRight: 10,
  },
  checkboxChecked: { backgroundColor: '#3498db' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  checkboxLabel: { fontSize: 14, color: '#2c3e50', fontWeight: '500' },

  // Buttons
  submitButton: {
    backgroundColor: '#3498db', borderRadius: 10, padding: 16,
    alignItems: 'center', marginTop: 10, elevation: 3,
  },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelButtonText: { color: '#7f8c8d', fontSize: 15, fontWeight: '600' },
});

export default AddEditEducationScreen;