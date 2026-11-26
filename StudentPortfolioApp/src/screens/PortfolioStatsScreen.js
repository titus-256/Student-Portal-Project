import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../api/apiService';

const PortfolioStatsScreen = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await api.getPortfolioStats();
      if (res && !res.error) {
        setStats(res);
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to load stats');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      load();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Never';
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  if (!stats) return null;

  const StatCard = ({ icon, value, label, color }) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Hero Card */}
      <View style={styles.heroCard}>
        <Text style={styles.heroIcon}>📊</Text>
        <Text style={styles.heroTitle}>Portfolio Analytics</Text>
        <Text style={styles.heroSubtitle}>
          Track how others engage with your portfolio
        </Text>
      </View>

      {/* Big Stats Grid */}
      <View style={styles.statsGrid}>
        <StatCard icon="👁️" value={stats.views} label="Views" color="#3498db" />
        <StatCard icon="⬇️" value={stats.downloads} label="Downloads" color="#27ae60" />
        <StatCard icon="📤" value={stats.shares} label="Shares" color="#9b59b6" />
        <StatCard icon="❤️" value={stats.likes} label="Likes" color="#e74c3c" />
      </View>

      {/* Total Engagement */}
      <View style={styles.engagementCard}>
        <Text style={styles.engagementLabel}>Total Engagement</Text>
        <Text style={styles.engagementValue}>{stats.total_engagement}</Text>
        <Text style={styles.engagementSubtext}>
          Across all interactions
        </Text>
      </View>

      {/* Rank Card */}
      <View style={styles.rankCard}>
        <View style={styles.rankIconContainer}>
          <Text style={styles.rankIcon}>🏆</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.rankTitle}>Your Ranking</Text>
          <Text style={styles.rankValue}>
            #{stats.rank} of {stats.total_students} students
          </Text>
          <Text style={styles.rankSubtext}>
            {stats.rank === 1
              ? '🎉 You have the most engaged portfolio!'
              : stats.rank <= 3
              ? '⭐ You are in the top 3!'
              : stats.rank <= 10
              ? '👏 You are in the top 10!'
              : 'Keep sharing to climb higher!'}
          </Text>
        </View>
      </View>

      {/* Last Activity */}
      <View style={styles.infoCard}>
        <Text style={styles.infoLabel}>Last Viewed</Text>
        <Text style={styles.infoValue}>{formatDate(stats.last_viewed)}</Text>
        <Text style={styles.infoLabel}>Analytics Started</Text>
        <Text style={styles.infoValue}>{formatDate(stats.created_at)}</Text>
      </View>

      {/* Tips Card */}
      <View style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>💡 Boost Your Engagement</Text>
        <Text style={styles.tipText}>
          • Share your portfolio link on social media
        </Text>
        <Text style={styles.tipText}>
          • Add more projects with detailed descriptions
        </Text>
        <Text style={styles.tipText}>
          • Keep certifications and achievements updated
        </Text>
        <Text style={styles.tipText}>
          • Ask classmates to view and rate your portfolio
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 15, paddingBottom: 30 },
  heroCard: {
    backgroundColor: '#3498db',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  heroIcon: { fontSize: 48, marginBottom: 8 },
  heroTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  heroSubtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  statIcon: { fontSize: 24, marginBottom: 6 },
  statValue: { fontSize: 28, fontWeight: 'bold', color: '#2c3e50' },
  statLabel: { fontSize: 13, color: '#95a5a6', marginTop: 2 },
  engagementCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#3498db',
  },
  engagementLabel: {
    fontSize: 14,
    color: '#7f8c8d',
    marginBottom: 6,
    fontWeight: '600',
  },
  engagementValue: {
    fontSize: 44,
    fontWeight: 'bold',
    color: '#3498db',
  },
  engagementSubtext: { fontSize: 12, color: '#95a5a6', marginTop: 4 },
  rankCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  rankIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff8e1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  rankIcon: { fontSize: 32 },
  rankTitle: { fontSize: 14, color: '#7f8c8d', fontWeight: '600', marginBottom: 4 },
  rankValue: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50', marginBottom: 4 },
  rankSubtext: { fontSize: 12, color: '#f39c12', fontWeight: '500' },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  infoLabel: { fontSize: 12, color: '#95a5a6', marginBottom: 4, marginTop: 8 },
  infoValue: { fontSize: 14, color: '#2c3e50', fontWeight: '600', marginBottom: 4 },
  tipsCard: {
    backgroundColor: '#fff8e1',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f39c12',
  },
  tipsTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#e67e22',
    marginBottom: 10,
  },
  tipText: {
    fontSize: 13,
    color: '#7f8c8d',
    lineHeight: 22,
  },
});

export default PortfolioStatsScreen;