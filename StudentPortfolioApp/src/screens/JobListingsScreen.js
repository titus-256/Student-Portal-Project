import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  TextInput,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';
import Icon from 'react-native-vector-icons/Ionicons';


const JobListingsScreen = ({ navigation }) => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const loadJobs = async () => {
    try {
      const res = await api.getJobListings(search);
      if (Array.isArray(res)) setJobs(res);
    } catch (e) {
      Alert.alert('Error', 'Failed to load jobs');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadJobs();
    }, [])
  );

  React.useLayoutEffect(() => {
  navigation.setOptions({
    headerRight: () => (
      <TouchableOpacity
        onPress={() => navigation.navigate('MyApplications')}
        style={{ marginRight: 15 }}
      >
        <Icon name="document-text-outline" size={22} color="#fff" />
      </TouchableOpacity>
    ),
  });
}, [navigation]);

  const onRefresh = () => {
    setRefreshing(true);
    loadJobs();
  };

  const handleSearch = () => {
    setLoading(true);
    loadJobs();
  };

  const getTypeColor = (type) => {
    const colors = {
      'Full-time': '#27ae60',
      'Part-time': '#f39c12',
      'Internship': '#3498db',
      'Apprenticeship': '#9b59b6',
      'Contract': '#e67e22',
    };
    return colors[type] || '#95a5a6';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const daysUntilDeadline = (deadline) => {
    if (!deadline) return null;
    const diff = Math.ceil((new Date(deadline) - new Date()) / (1000 * 60 * 60 * 24));
    return diff;
  };

  const renderItem = ({ item }) => {
    const days = daysUntilDeadline(item.application_deadline);
    const urgent = days !== null && days <= 7 && days >= 0;
    const expired = days !== null && days < 0;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('JobDetail', { jobId: item.id })}
        activeOpacity={0.7}
      >
        <View style={styles.cardHeader}>
          <View style={styles.companyIcon}>
            <Text style={styles.companyIconText}>
              {item.partner_name?.charAt(0) || '?'}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.jobTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <Text style={styles.companyName}>{item.partner_name}</Text>
          </View>
        </View>

        <View style={styles.tagRow}>
          <View style={[styles.tag, { backgroundColor: getTypeColor(item.employment_type) }]}>
            <Text style={styles.tagText}>{item.employment_type}</Text>
          </View>
          {item.location && (
            <View style={[styles.tag, { backgroundColor: '#ecf0f1' }]}>
              <Text style={[styles.tagText, { color: '#2c3e50' }]}>
                📍 {item.location}
              </Text>
            </View>
          )}
        </View>

        {item.description && (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        <View style={styles.cardFooter}>
          {item.salary_range && (
            <Text style={styles.salary}>💰 {item.salary_range}</Text>
          )}
          {urgent && (
            <Text style={styles.urgent}>⏰ {days} days left</Text>
          )}
          {expired && (
            <Text style={styles.expired}>❌ Closed</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="🔍 Search jobs..."
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#3498db" />
        </View>
      ) : jobs.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyIcon}>💼</Text>
          <Text style={styles.emptyText}>No jobs available</Text>
          <Text style={styles.emptySubtext}>
            {search ? 'Try a different search' : 'Check back later for opportunities'}
          </Text>
        </View>
      ) : (
        <FlatList
          data={jobs}
          renderItem={renderItem}
          keyExtractor={(i) => i.id.toString()}
          contentContainerStyle={styles.listContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  searchContainer: {
    padding: 15,
    paddingBottom: 5,
  },
  searchInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    elevation: 2,
  },
  listContainer: { padding: 15 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  cardHeader: { flexDirection: 'row', marginBottom: 12 },
  companyIcon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  companyIconText: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  jobTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 2 },
  companyName: { fontSize: 13, color: '#7f8c8d' },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tagText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  description: { fontSize: 13, color: '#7f8c8d', lineHeight: 18, marginBottom: 8 },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  salary: { fontSize: 13, color: '#27ae60', fontWeight: '600' },
  urgent: { fontSize: 12, color: '#e74c3c', fontWeight: '600' },
  expired: { fontSize: 12, color: '#95a5a6', fontWeight: '600' },
  emptyIcon: { fontSize: 60, marginBottom: 12 },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#2c3e50' },
  emptySubtext: { fontSize: 14, color: '#95a5a6', marginTop: 6, textAlign: 'center' },
});

export default JobListingsScreen;