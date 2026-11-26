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

const EMPLOYMENT_TYPES = ['Internship', 'Attachment', 'Part-time', 'Full-time', 'Apprenticeship'];

const AddEditExperienceScreen = ({ route, navigation }) => {
  const existing = route.params?.experience;
  const isEdit = !!existing;

  const [formData, setFormData] = useState({
    company: '',
    position: '',
    employment_type: 'Internship',
    industry_sector: '',
    description: '',
    location: '',
    start_date: '',
    end_date: '',
    current: false,
    supervisor_name: '',
    supervisor_contact: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existing) {
      setFormData({
        company: existing.company || '',
        position: existing.position || '',
        employment_type: existing.employment_type || 'Internship',
        industry_sector: existing.industry_sector || '',
        description: existing.description || '',
        location: existing.location || '',
        start_date: existing.start_date || '',
        end_date: existing.end_date || '',
        current: existing.current == 1,
        supervisor_name: existing.supervisor_name || '',
        supervisor_contact: existing.supervisor_contact || '',
      });
      navigation.setOptions({ title: 'Edit Experience' });
    } else {
      navigation.setOptions({ title: 'Add Experience' });
    }
  }, [existing]);

  const handleSubmit = async () => {
    if (!formData.company.trim()) {
      Alert.alert('Error', 'Company is required');
      return;
    }
    if (!formData.position.trim()) {
      Alert.alert('Error', 'Position is required');
      return;
    }

    setLoading(true);
    try {
      const payload = { ...formData, current: formData.current ? 1 : 0 };
      let response;
      if (isEdit) {
        response = await api.updateExperience(existing.id, payload);
      } else {
        response = await api.addExperience(payload);
      }

      if (response.success) {
        Alert.alert('Success', isEdit ? 'Experience updated!' : 'Experience added!');
        navigation.goBack();
      } else {
        Alert.alert('Error', response.error || 'Failed to save');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const updateField = (key, value) => setFormData((prev) => ({ ...prev, [key]: value }));

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.field}>
          <Text style={styles.label}>Company *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Google Inc."
            value={formData.company}
            onChangeText={(t) => updateField('company', t)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Position *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Software Engineer Intern"
            value={formData.position}
            onChangeText={(t) => updateField('position', t)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Employment Type</Text>
          <View style={styles.chipRow}>
            {EMPLOYMENT_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.chip,
                  formData.employment_type === type && styles.chipActive,
                ]}
                onPress={() => updateField('employment_type', type)}
              >
                <Text
                  style={[
                    styles.chipText,
                    formData.employment_type === type && styles.chipTextActive,
                  ]}
                >
                  {type}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Industry Sector</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Information Technology"
            value={formData.industry_sector}
            onChangeText={(t) => updateField('industry_sector', t)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Location</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Kampala, Uganda"
            value={formData.location}
            onChangeText={(t) => updateField('location', t)}
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.field, styles.halfField]}>
            <Text style={styles.label}>Start Date</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              value={formData.start_date}
              onChangeText={(t) => updateField('start_date', t)}
            />
          </View>

          <View style={[styles.field, styles.halfField]}>
            <Text style={styles.label}>End Date</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              value={formData.end_date}
              onChangeText={(t) => updateField('end_date', t)}
              editable={!formData.current}
            />
          </View>
        </View>

        <TouchableOpacity
          style={styles.checkboxRow}
          onPress={() => updateField('current', !formData.current)}
        >
          <View style={[styles.checkbox, formData.current && styles.checkboxChecked]}>
            {formData.current && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>I currently work here</Text>
        </TouchableOpacity>

        <View style={styles.field}>
          <Text style={styles.label}>Supervisor Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Mr. John Doe"
            value={formData.supervisor_name}
            onChangeText={(t) => updateField('supervisor_name', t)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Supervisor Contact</Text>
          <TextInput
            style={styles.input}
            placeholder="+256 7XX XXX XXX"
            value={formData.supervisor_contact}
            onChangeText={(t) => updateField('supervisor_contact', t)}
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe your role and responsibilities..."
            value={formData.description}
            onChangeText={(t) => updateField('description', t)}
            multiline
            numberOfLines={5}
          />
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>
              {isEdit ? 'Update Experience' : 'Add Experience'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scrollContainer: { padding: 20 },
  field: { marginBottom: 16 },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    fontSize: 15,
  },
  textArea: { height: 110, textAlignVertical: 'top' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#fff',
  },
  chipActive: { backgroundColor: '#3498db', borderColor: '#3498db' },
  chipText: { fontSize: 13, color: '#7f8c8d', fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkboxChecked: { backgroundColor: '#3498db' },
  checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  checkboxLabel: { fontSize: 14, color: '#2c3e50' },
  submitButton: {
    backgroundColor: '#3498db',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelButtonText: { color: '#7f8c8d', fontSize: 15, fontWeight: '600' },
});

export default AddEditExperienceScreen;