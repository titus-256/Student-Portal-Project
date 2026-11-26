import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import api from '../api/apiService';

const JobDetailScreen = ({ route, navigation }) => {
  const { jobId } = route.params;
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadJob();
  }, [jobId]);

  const loadJob = async () => {
    try {
      const res = await api.getJobById(jobId);
      if (res && res.id) {
        setJob(res);
      } else {
        Alert.alert('Error', 'Job not found');
        navigation.goBack();
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to load job details');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      Pending: '#f39c12',
      Reviewing: '#3498db',
      Shortlisted: '#9b59b6',
      Interview: '#e67e22',
      Accepted: '#27ae60',
      Rejected: '#e74c3c',
    };
    return colors[status] || '#95a5a6';
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  if (!job) return null;

  const daysLeft = job.application_deadline
    ? Math.ceil((new Date(job.application_deadline) - new Date()) / (1000 * 60 * 60 * 24))
    : null;
  const isExpired = daysLeft !== null && daysLeft < 0;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.companyIcon}>
            <Text style={styles.companyIconText}>
              {job.partner_name?.charAt(0) || '?'}
            </Text>
          </View>
          <Text style={styles.jobTitle}>{job.title}</Text>
          <Text style={styles.companyName}>{job.partner_name}</Text>

          <View style={styles.tagRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{job.employment_type}</Text>
            </View>
            {job.location && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>📍 {job.location}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Key Info */}
        <View style={styles.infoCard}>
          {job.salary_range && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>💰 Salary</Text>
              <Text style={styles.infoValue}>{job.salary_range}</Text>
            </View>
          )}
          {job.application_deadline && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>⏰ Deadline</Text>
              <Text
                style={[
                  styles.infoValue,
                  isExpired && { color: '#e74c3c' },
                ]}
              >
                {job.application_deadline}
                {daysLeft !== null && !isExpired && ` (${daysLeft} days left)`}
                {isExpired && ' (Expired)'}
              </Text>
            </View>
          )}
          {job.partner_website && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>🌐 Website</Text>
              <Text style={styles.infoValue}>{job.partner_website}</Text>
            </View>
          )}
        </View>

        {/* Description */}
        {job.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Job Description</Text>
            <Text style={styles.sectionText}>{job.description}</Text>
          </View>
        )}

        {/* Requirements */}
        {job.requirements && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Requirements</Text>
            <Text style={styles.sectionText}>{job.requirements}</Text>
          </View>
        )}

        {/* Application Status */}
        {job.has_applied && (
          <View style={[styles.statusCard, { borderColor: getStatusColor(job.application_status) }]}>
            <Text style={styles.statusLabel}>✅ You have applied</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(job.application_status) }]}>
              <Text style={styles.statusBadgeText}>{job.application_status}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Apply Button */}
      {!job.has_applied && !isExpired && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.applyButton}
            onPress={() => navigation.navigate('ApplyJob', { job })}
          >
            <Text style={styles.applyButtonText}>Apply for this Job</Text>
          </TouchableOpacity>
        </View>
      )}
      {isExpired && (
        <View style={styles.footer}>
          <View style={[styles.applyButton, { backgroundColor: '#95a5a6' }]}>
            <Text style={styles.applyButtonText}>Application Closed</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { paddingBottom: 100 },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#ecf0f1',
  },
  companyIcon: {
    width: 70,
    height: 70,
    borderRadius: 15,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  companyIconText: { color: '#fff', fontSize: 30, fontWeight: 'bold' },
  jobTitle: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center', marginBottom: 4 },
  companyName: { fontSize: 15, color: '#7f8c8d', marginBottom: 12 },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  badge: {
    backgroundColor: '#ecf0f1',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  badgeText: { fontSize: 12, color: '#2c3e50', fontWeight: '600' },
  infoCard: {
    backgroundColor: '#fff',
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: { fontSize: 14, color: '#7f8c8d' },
  infoValue: { fontSize: 14, color: '#2c3e50', fontWeight: '600', flex: 1, textAlign: 'right' },
  section: {
    backgroundColor: '#fff',
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 10 },
  sectionText: { fontSize: 14, color: '#7f8c8d', lineHeight: 22 },
  statusCard: {
    backgroundColor: '#fff',
    margin: 15,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusLabel: { fontSize: 14, fontWeight: '600', color: '#2c3e50' },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusBadgeText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 15,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#ecf0f1',
  },
  applyButton: {
    backgroundColor: '#27ae60',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  applyButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});

export default JobDetailScreen;