import React, { useState } from 'react';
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

const ApplyJobScreen = ({ route, navigation }) => {
  const { job } = route.params;
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!coverLetter.trim()) {
      Alert.alert('Error', 'Please write a cover letter');
      return;
    }
    if (coverLetter.trim().length < 50) {
      Alert.alert('Error', 'Cover letter should be at least 50 characters');
      return;
    }

    setLoading(true);
    try {
      const res = await api.applyForJob({
        job_listing_id: job.id,
        cover_letter: coverLetter.trim(),
        resume_url: resumeUrl.trim() || null,
      });

      if (res.success) {
        Alert.alert(
          '✅ Application Submitted',
          'Your application has been submitted successfully. You can track its status in "My Applications".',
          [
            {
              text: 'View Applications',
              onPress: () => navigation.replace('MyApplications'),
            },
            {
              text: 'OK',
              onPress: () => navigation.goBack(),
            },
          ]
        );
      } else {
        Alert.alert('Error', res.error || 'Failed to submit application');
      }
    } catch (e) {
      Alert.alert('Error', e.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Job Summary */}
        <View style={styles.jobCard}>
          <Text style={styles.jobLabel}>Applying for:</Text>
          <Text style={styles.jobTitle}>{job.title}</Text>
          <Text style={styles.jobCompany}>{job.partner_name}</Text>
        </View>

        {/* Tips */}
        <View style={styles.tipsCard}>
          <Text style={styles.tipsTitle}>💡 Tips for a strong application:</Text>
          <Text style={styles.tipText}>
            • Introduce yourself and your qualifications
          </Text>
          <Text style={styles.tipText}>
            • Mention why you're interested in this specific role
          </Text>
          <Text style={styles.tipText}>
            • Highlight relevant skills and experience
          </Text>
          <Text style={styles.tipText}>
            • Keep it concise but personal (150-300 words)
          </Text>
        </View>

        {/* Cover Letter */}
        <View style={styles.field}>
          <Text style={styles.label}>Cover Letter *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Dear Hiring Manager,&#10;&#10;I am writing to express my interest in..."
            value={coverLetter}
            onChangeText={setCoverLetter}
            multiline
            numberOfLines={10}
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>
            {coverLetter.length} characters {coverLetter.length >= 50 ? '✅' : `(${50 - coverLetter.length} more needed)`}
          </Text>
        </View>

        {/* Resume URL */}
        <View style={styles.field}>
          <Text style={styles.label}>Resume URL (optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="https://drive.google.com/your-resume"
            value={resumeUrl}
            onChangeText={setResumeUrl}
            autoCapitalize="none"
            keyboardType="url"
          />
          <Text style={styles.hint}>
            Link to your resume on Google Drive, Dropbox, etc.
          </Text>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={styles.submitButton}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Submit Application</Text>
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
  scrollContent: { padding: 20 },
  jobCard: {
    backgroundColor: '#3498db',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  jobLabel: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginBottom: 4 },
  jobTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  jobCompany: { fontSize: 14, color: 'rgba(255,255,255,0.9)' },
  tipsCard: {
    backgroundColor: '#fff3cd',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#ffc107',
  },
  tipsTitle: { fontSize: 14, fontWeight: 'bold', color: '#856404', marginBottom: 8 },
  tipText: { fontSize: 13, color: '#856404', lineHeight: 20 },
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    fontSize: 15,
  },
  textArea: { minHeight: 180, textAlignVertical: 'top' },
  charCount: { fontSize: 12, color: '#95a5a6', marginTop: 6, textAlign: 'right' },
  hint: { fontSize: 12, color: '#95a5a6', marginTop: 4 },
  submitButton: {
    backgroundColor: '#27ae60',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelButtonText: { color: '#7f8c8d', fontSize: 15, fontWeight: '600' },
});

export default ApplyJobScreen;