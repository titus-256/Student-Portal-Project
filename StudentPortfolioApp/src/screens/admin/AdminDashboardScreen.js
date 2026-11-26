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
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../api/apiService';

const AdminDashboardScreen = ({ navigation }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [admin, setAdmin] = useState(null);

  const load = async () => {
    try {
      const adminData = await AsyncStorage.getItem('admin');
      if (adminData) setAdmin(JSON.parse(adminData));

      const res = await api.getAdminDashboard();
      if (res.success) setStats(res.data);
    } catch (e) {
      console.error('Dashboard error:', e);
      Alert.alert('Error', 'Failed to load dashboard');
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

  const handleLogout = () => {
    Alert.alert('Logout', 'Sign out of admin panel?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.adminLogout();
          } catch (e) {
            // ignore
          }
          await AsyncStorage.removeItem('adminToken');
          await AsyncStorage.removeItem('admin');
          navigation.replace('Login');
        },
      },
    ]);
  };

  const StatCard = ({ icon, value, label, color }) => (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <Text style={styles.statValue}>{value ?? 0}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  const MenuButton = ({ icon, title, subtitle, onPress, badge }) => (
    <TouchableOpacity style={styles.menuBtn} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.menuIconWrap}>
        <Text style={styles.menuIcon}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.menuTitle}>{title}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
      {badge > 0 && (
        <View style={styles.menuBadge}>
          <Text style={styles.menuBadgeText}>{badge}</Text>
        </View>
      )}
      <Text style={styles.menuArrow}>›</Text>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#1a1a2e" />
      </View>
    );
  }

  if (!stats) return null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcome}>Welcome back,</Text>
          <Text style={styles.adminName}>{admin?.name || 'Admin'}</Text>
          <Text style={styles.adminRole}>{admin?.department || 'System Administrator'}</Text>
        </View>
        <TouchableOpacity style={styles.logoutIconBtn} onPress={handleLogout}>
          <Text style={styles.logoutIcon}>🚪</Text>
        </TouchableOpacity>
      </View>

      {/* Overview Stats */}
      <Text style={styles.sectionTitle}>Overview</Text>
      <View style={styles.statsGrid}>
        <StatCard icon="👥" value={stats.total_students} label="Students" color="#3498db" />
        <StatCard icon="🎓" value={stats.active_students} label="Active" color="#27ae60" />
        <StatCard icon="🏷️" value={stats.total_trade_categories} label="Trades" color="#9b59b6" />
        <StatCard icon="📚" value={stats.total_courses} label="Courses" color="#e67e22" />
      </View>

      {/* Career Stats */}
      <Text style={styles.sectionTitle}>Career & Jobs</Text>
      <View style={styles.statsGrid}>
        <StatCard icon="🤝" value={stats.total_partners} label="Partners" color="#3498db" />
        <StatCard icon="💼" value={stats.active_jobs} label="Active Jobs" color="#27ae60" />
        <StatCard icon="📋" value={stats.total_applications} label="Applications" color="#9b59b6" />
        <StatCard icon="⏳" value={stats.pending_applications} label="Pending" color="#e74c3c" />
      </View>

      {/* Equipment Stats */}
      <Text style={styles.sectionTitle}>Equipment</Text>
      <View style={styles.statsGrid}>
        <StatCard icon="🔧" value={stats.total_equipment} label="Total" color="#3498db" />
        <StatCard icon="✅" value={stats.available_equipment} label="Available" color="#27ae60" />
        <StatCard icon="📅" value={stats.pending_reservations} label="Pending Req." color="#e74c3c" />
        <StatCard icon="📜" value={stats.pending_certifications} label="To Verify" color="#f39c12" />
      </View>

      {/* Engagement */}
      <Text style={styles.sectionTitle}>Portfolio Engagement</Text>
      <View style={styles.engagementCard}>
        <View style={styles.engagementRow}>
          <View style={styles.engagementItem}>
            <Text style={styles.engagementIcon}>👁️</Text>
            <Text style={styles.engagementValue}>{stats.total_views}</Text>
            <Text style={styles.engagementLabel}>Views</Text>
          </View>
          <View style={styles.engagementItem}>
            <Text style={styles.engagementIcon}>⬇️</Text>
            <Text style={styles.engagementValue}>{stats.total_downloads}</Text>
            <Text style={styles.engagementLabel}>Downloads</Text>
          </View>
          <View style={styles.engagementItem}>
            <Text style={styles.engagementIcon}>📤</Text>
            <Text style={styles.engagementValue}>{stats.total_shares}</Text>
            <Text style={styles.engagementLabel}>Shares</Text>
          </View>
          <View style={styles.engagementItem}>
            <Text style={styles.engagementIcon}>❤️</Text>
            <Text style={styles.engagementValue}>{stats.total_likes}</Text>
            <Text style={styles.engagementLabel}>Likes</Text>
          </View>
        </View>
      </View>

      {/* Management Menu */}
      <Text style={styles.sectionTitle}>Management</Text>

      <MenuButton
        icon="👥"
        title="Students"
        subtitle="Manage student accounts"
        onPress={() => navigation.navigate('AdminStudents')}
      />
      <MenuButton
        icon="🏷️"
        title="Trade Categories"
        subtitle="Manage vocational trades"
        onPress={() => navigation.navigate('AdminTrades')}
      />
      <MenuButton
        icon="📚"
        title="Courses"
        subtitle="Manage course offerings"
        onPress={() => navigation.navigate('AdminCourses')}
      />
      <MenuButton
        icon="🔧"
        title="Equipment"
        subtitle="Manage workshop equipment"
        onPress={() => navigation.navigate('AdminEquipment')}
      />
      <MenuButton
        icon="📅"
        title="Equipment Reservations"
        subtitle="Approve or deny requests"
        onPress={() => navigation.navigate('AdminReservations')}
        badge={stats.pending_reservations}
      />
      <MenuButton
        icon="🤝"
        title="Industry Partners"
        subtitle="Manage partner companies"
        onPress={() => navigation.navigate('AdminPartners')}
      />
      <MenuButton
        icon="💼"
        title="Job Listings"
        subtitle="Post and manage jobs"
        onPress={() => navigation.navigate('AdminJobs')}
      />
      <MenuButton
        icon="📋"
        title="Job Applications"
        subtitle="Review student applications"
        onPress={() => navigation.navigate('AdminApplications')}
        badge={stats.pending_applications}
      />
      <MenuButton
        icon="📜"
        title="Verify Certifications"
        subtitle="Approve student certifications"
        onPress={() => navigation.navigate('AdminCertifications')}
        badge={stats.pending_certifications}
      />
      <MenuButton
        icon="⚙️"
        title="System Settings"
        subtitle="Configure the platform"
        onPress={() => navigation.navigate('AdminSettings')}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollContent: { padding: 15, paddingBottom: 30 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
  },
  welcome: { color: 'rgba(255,255,255,0.7)', fontSize: 13 },
  adminName: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginTop: 4 },
  adminRole: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 },
  logoutIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoutIcon: { fontSize: 22 },
  sectionTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 10,
    marginTop: 10,
    letterSpacing: 0.3,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderLeftWidth: 4,
    elevation: 2,
  },
  statIcon: { fontSize: 20, marginBottom: 4 },
  statValue: { fontSize: 24, fontWeight: 'bold', color: '#2c3e50' },
  statLabel: { fontSize: 11, color: '#95a5a6', marginTop: 2 },
  engagementCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    elevation: 2,
  },
  engagementRow: { flexDirection: 'row', justifyContent: 'space-around' },
  engagementItem: { alignItems: 'center' },
  engagementIcon: { fontSize: 22, marginBottom: 4 },
  engagementValue: { fontSize: 20, fontWeight: 'bold', color: '#2c3e50' },
  engagementLabel: { fontSize: 11, color: '#95a5a6', marginTop: 2 },
  menuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    elevation: 1,
  },
  menuIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#f0f3f7',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuIcon: { fontSize: 20 },
  menuTitle: { fontSize: 15, fontWeight: '600', color: '#2c3e50' },
  menuSubtitle: { fontSize: 12, color: '#95a5a6', marginTop: 2 },
  menuBadge: {
    backgroundColor: '#e74c3c',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginRight: 8,
  },
  menuBadgeText: { color: '#fff', fontSize: 11, fontWeight: 'bold' },
  menuArrow: { fontSize: 24, color: '#bdc3c7', fontWeight: '300' },
});

export default AdminDashboardScreen;