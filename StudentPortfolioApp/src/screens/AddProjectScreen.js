import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// OPTIONS
// ─────────────────────────────────────────────
const STATUS_OPTIONS = [
  { value: 'Planning', label: 'Planning', icon: '📝', color: '#95a5a6' },
  { value: 'In Progress', label: 'In Progress', icon: '🔨', color: '#f39c12' },
  { value: 'Completed', label: 'Completed', icon: '✅', color: '#27ae60' },
  { value: 'On Hold', label: 'On Hold', icon: '⏸️', color: '#e74c3c' },
];

const TYPE_OPTIONS = [
  { value: 'Individual', label: 'Individual', icon: '👤' },
  { value: 'Group', label: 'Group', icon: '👥' },
  { value: 'Capstone', label: 'Capstone', icon: '🎓' },
  { value: 'Industrial Attachment', label: 'Attachment', icon: '🏭' },
];

// ─────────────────────────────────────────────
// COMPONENT
// ─────────────────────────────────────────────
const AddProjectScreen = ({ route, navigation }) => {
  const existing = route?.params?.project;
  const isEdit = !!existing;

  const [formData, setFormData] = useState({
    title: existing?.title || '',
    description: existing?.description || '',
    technologies: existing?.technologies || '',
    project_type: existing?.project_type || 'Individual',
    status: existing?.status || 'Planning',
    project_url: existing?.project_url || '',
    github_url: existing?.github_url || '',
    image_url: existing?.image_url || '',
  });
  const [loading, setLoading] = useState(false);

  const update = (key, value) => setFormData((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Project title is required');
      return;
    }
    if (!formData.description.trim()) {
      Alert.alert('Error', 'Description is required');
      return;
    }
    if (formData.title.length < 3) {
      Alert.alert('Error', 'Title must be at least 3 characters');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        ...formData,
        title: formData.title.trim(),
        description: formData.description.trim(),
      };

      const res = isEdit
        ? await api.updateProject(existing.id, payload)
        : await api.addProject(payload);

      if (res.success) {
        Alert.alert('Success', isEdit ? 'Project updated!' : 'Project added!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('Error', res.error || 'Failed to save project');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container}>
        <View style={styles.formContainer}>
          {/* Title */}
          <Text style={styles.label}>Project Title *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Student Portfolio App"
            placeholderTextColor="#999"
            value={formData.title}
            onChangeText={(t) => update('title', t)}
            maxLength={200}
          />
          <Text style={styles.hint}>{formData.title.length}/200</Text>

          {/* Description */}
          <Text style={styles.label}>Description *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="What does this project do? What problem does it solve?"
            placeholderTextColor="#999"
            value={formData.description}
            onChangeText={(t) => update('description', t)}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            maxLength={2000}
          />
          <Text style={styles.hint}>{formData.description.length}/2000</Text>

          {/* Technologies */}
          <Text style={styles.label}>Technologies Used</Text>
          <Text style={styles.subLabel}>Separate with commas</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., React Native, PHP, MySQL"
            placeholderTextColor="#999"
            value={formData.technologies}
            onChangeText={(t) => update('technologies', t)}
          />

          {/* Type */}
          <Text style={styles.label}>Project Type</Text>
          <View style={styles.chipRow}>
            {TYPE_OPTIONS.map((t) => (
              <TouchableOpacity
                key={t.value}
                style={[
                  styles.chip,
                  formData.project_type === t.value && styles.chipActive,
                ]}
                onPress={() => update('project_type', t.value)}
              >
                <Text style={styles.chipIcon}>{t.icon}</Text>
                <Text
                  style={[
                    styles.chipText,
                    formData.project_type === t.value && styles.chipTextActive,
                  ]}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Status */}
          <Text style={styles.label}>Status</Text>
          <View style={styles.chipRow}>
            {STATUS_OPTIONS.map((s) => (
              <TouchableOpacity
                key={s.value}
                style={[
                  styles.chip,
                  formData.status === s.value && {
                    backgroundColor: s.color,
                    borderColor: s.color,
                  },
                ]}
                onPress={() => update('status', s.value)}
              >
                <Text style={styles.chipIcon}>{s.icon}</Text>
                <Text
                  style={[
                    styles.chipText,
                    formData.status === s.value && styles.chipTextActive,
                  ]}
                >
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Project URL */}
          <Text style={styles.label}>Project URL</Text>
          <TextInput
            style={styles.input}
            placeholder="https://example.com/project"
            placeholderTextColor="#999"
            value={formData.project_url}
            onChangeText={(t) => update('project_url', t)}
            autoCapitalize="none"
            keyboardType="url"
          />

          {/* GitHub URL */}
          <Text style={styles.label}>GitHub URL</Text>
          <TextInput
            style={styles.input}
            placeholder="https://github.com/username/repo"
            placeholderTextColor="#999"
            value={formData.github_url}
            onChangeText={(t) => update('github_url', t)}
            autoCapitalize="none"
            keyboardType="url"
          />

          {/* Image URL */}
          <Text style={styles.label}>Image URL</Text>
          <TextInput
            style={styles.input}
            placeholder="https://... (image of your project)"
            placeholderTextColor="#999"
            value={formData.image_url}
            onChangeText={(t) => update('image_url', t)}
            autoCapitalize="none"
            keyboardType="url"
          />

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
                {isEdit ? 'Update Project' : '+ Add Project'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  formContainer: { padding: 20, paddingBottom: 40 },
  label: {
    fontSize: 14, fontWeight: 'bold', color: '#2c3e50',
    marginBottom: 6, marginTop: 16,
  },
  subLabel: { fontSize: 12, color: '#95a5a6', marginBottom: 8 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: '#e0e0e0', fontSize: 15,
    color: '#2c3e50',
  },
  textArea: { minHeight: 110, textAlignVertical: 'top' },
  hint: { fontSize: 11, color: '#95a5a6', textAlign: 'right', marginTop: 4 },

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

  submitButton: {
    backgroundColor: '#27ae60', borderRadius: 10, padding: 16,
    alignItems: 'center', marginTop: 24, elevation: 3,
  },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelText: { color: '#95a5a6', fontSize: 15, fontWeight: '600' },
});

export default AddProjectScreen;