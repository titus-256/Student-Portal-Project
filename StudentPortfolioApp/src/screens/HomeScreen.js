import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Image,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/apiService';

const HomeScreen = ({ navigation }) => {
  //the user: current stored value, setUser : function to update that value 
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    education: 0,
    experience: 0,
    skills: 0,
    projects: 0,
    certifications: 0,
    achievements: 0,
    languages: 0,
    social_media: 0,
  });
  const [analytics, setAnalytics] = useState({
    views: 0,
    downloads: 0,
    shares: 0,
    likes: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  //job of loadData is to fetch and update all the necessary data for the home screen
  const loadData = async () => {
    try {
      // Load user
      const userData = await AsyncStorage.getItem('user');
      if (userData) setUser(JSON.parse(userData));

      // Load profile (gets all counts)
      if (userData) {
        const parsed = JSON.parse(userData);
        const [profile, portfolioCounts] = await Promise.all([
          api.getProfile(parsed.id),
          api.getPortfolioItemCounts(),
        ]);
        if (profile) {

          // .length gives the count of items in each category
          // to avoid  error we use "?." which means if the property exists, use its length; otherwise, use 0
          setStats({
            education: profile.education?.length || 0,
            experience: profile.experience?.length || 0,
            skills: profile.skills?.length || 0,
            projects: profile.projects?.length || 0,
            certifications: portfolioCounts.certifications,
            achievements: portfolioCounts.achievements,
            languages: portfolioCounts.languages,
            social_media: portfolioCounts.social_media,
          });
        }
      }

      // Load analytics
      try {
        const statsResponse = await api.getPortfolioStats();
        if (statsResponse && !statsResponse.error) {
          setAnalytics({
            views: statsResponse.views || 0,
            downloads: statsResponse.downloads || 0,
            shares: statsResponse.shares || 0,
            likes: statsResponse.likes || 0,
          });
        }
      } catch (e) {
        // Analytics may not exist yet
      }
    } catch (error) {
      console.error('Home load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  // Compute portfolio completion percentage
  const totalItems = Object.values(stats).reduce((sum, v) => sum + v, 0);
  const maxItems = 20; // Aim for at least 20 items
  const completion = Math.min(100, Math.round((totalItems / maxItems) * 100));


  // if loading is true (display loading indicator)
  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  const PortfolioCard = ({ icon, label, count, color, onPress }) => (
    <TouchableOpacity
      style={styles.portfolioCard}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.cardIconCircle, { backgroundColor: color + '20' }]}>
        <Text style={styles.cardIcon}>{icon}</Text>
      </View>
      <Text style={styles.cardCount}>{count}</Text>
      <Text style={styles.cardLabel}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ═══ HEADER ═══ */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>{user?.name || 'Student'}</Text>
            <Text style={styles.headerMeta}>
              {user?.student_id} • {user?.department || 'No dept'}
            </Text>
          </View>
          {user?.profile_image ? (
            <Image
              source={{ uri: user.profile_image }}
              style={styles.avatar}
            />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {user?.name?.charAt(0) || '?'}
              </Text>
            </View>
          )}
        </View>

        {/* Completion Meter */}
        <View style={styles.completionBox}>
          <View style={styles.completionHeader}>
            <Text style={styles.completionLabel}>📊 Portfolio Completion</Text>
            <Text style={styles.completionPercent}>{completion}%</Text>
          </View>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${completion}%` }]} />
          </View>
          <Text style={styles.completionHint}>
            {completion >= 80
              ? '🎉 Excellent! Your portfolio is impressive'
              : completion >= 50
              ? '👍 Good progress! Keep adding more'
              : '💡 Add more items to stand out to employers'}
          </Text>
        </View>
      </View>

      {/* ═══ ANALYTICS ═══ */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📈 Portfolio Analytics</Text>
        <View style={styles.analyticsRow}>
          <View style={styles.analyticsItem}>
            <Text style={styles.analyticsIcon}>👁️</Text>
            <Text style={styles.analyticsValue}>{analytics.views}</Text>
            <Text style={styles.analyticsLabel}>Views</Text>
          </View>
          <View style={styles.analyticsItem}>
            <Text style={styles.analyticsIcon}>⬇️</Text>
            <Text style={styles.analyticsValue}>{analytics.downloads}</Text>
            <Text style={styles.analyticsLabel}>Downloads</Text>
          </View>
          <View style={styles.analyticsItem}>
            <Text style={styles.analyticsIcon}>📤</Text>
            <Text style={styles.analyticsValue}>{analytics.shares}</Text>
            <Text style={styles.analyticsLabel}>Shares</Text>
          </View>
          <View style={styles.analyticsItem}>
            <Text style={styles.analyticsIcon}>❤️</Text>
            <Text style={styles.analyticsValue}>{analytics.likes}</Text>
            <Text style={styles.analyticsLabel}>Likes</Text>
          </View>
        </View>
      </View>

      {/* ═══ PORTFOLIO GRID ═══ */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>🎓 My Portfolio</Text>
          <Text style={styles.sectionCount}>{totalItems} items</Text>
        </View>

        <View style={styles.portfolioGrid}>
          <PortfolioCard
            icon="🎓"
            label="Education"
            count={stats.education}
            color="#3498db"
            onPress={() => navigation.navigate('Education')}
          />
          <PortfolioCard
            icon="💼"
            label="Experience"
            count={stats.experience}
            color="#f39c12"
            onPress={() => navigation.navigate('Experience')}
          />
          <PortfolioCard
            icon="⚡"
            label="Skills"
            count={stats.skills}
            color="#27ae60"
            onPress={() => navigation.navigate('Skills')}
          />
          <PortfolioCard
            icon="📁"
            label="Projects"
            count={stats.projects}
            color="#9b59b6"
            onPress={() => navigation.navigate('Projects')}
          />
          <PortfolioCard
            icon="📜"
            label="Certifications"
            count={stats.certifications}
            color="#e67e22"
            onPress={() => navigation.navigate('Certifications')}
          />
          <PortfolioCard
            icon="🏆"
            label="Achievements"
            count={stats.achievements}
            color="#e74c3c"
            onPress={() => navigation.navigate('Achievements')}
          />
          <PortfolioCard
            icon="🗣️"
            label="Languages"
            count={stats.languages}
            color="#16a085"
            onPress={() => navigation.navigate('Languages')}
          />
          <PortfolioCard
            icon="🔗"
            label="Social Media"
            count={stats.social_media}
            color="#2980b9"
            onPress={() => navigation.navigate('SocialMedia')}
          />
        </View>
      </View>

      {/* ═══ QUICK ACTIONS ═══ */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>⚡ Quick Actions</Text>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Profile')}
        >
          <View style={styles.actionLeft}>
            <Text style={styles.actionIcon}>👤</Text>
            <View>
              <Text style={styles.actionTitle}>View My Profile</Text>
              <Text style={styles.actionSubtitle}>See how employers view you</Text>
            </View>
          </View>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('Share')}
        >
          <View style={styles.actionLeft}>
            <Text style={styles.actionIcon}>📤</Text>
            <View>
              <Text style={styles.actionTitle}>Share Portfolio</Text>
              <Text style={styles.actionSubtitle}>Send to potential employers</Text>
            </View>
          </View>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate('PortfolioStats')}
        >
          <View style={styles.actionLeft}>
            <Text style={styles.actionIcon}>📊</Text>
            <View>
              <Text style={styles.actionTitle}>Detailed Analytics</Text>
              <Text style={styles.actionSubtitle}>See who's viewing your portfolio</Text>
            </View>
          </View>
          <Text style={styles.actionArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
};

// ─────────────────────────────────────────────
// STYLES
// ─────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // Header
  header: {
    backgroundColor: '#3498db',
    padding: 20,
    paddingTop: 30,
    paddingBottom: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
  name: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginTop: 4 },
  headerMeta: { color: 'rgba(255,255,255,0.75)', fontSize: 12, marginTop: 4 },
  avatar: {
    width: 56, height: 56, borderRadius: 28,
    borderWidth: 2, borderColor: '#fff',
  },
  avatarPlaceholder: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#fff',
  },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },

  // Completion
  completionBox: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12, padding: 14,
  },
  completionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  completionLabel: { color: '#fff', fontSize: 13, fontWeight: '600' },
  completionPercent: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  progressBar: {
    height: 8, backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 4, overflow: 'hidden', marginBottom: 8,
  },
  progressFill: {
    height: '100%', backgroundColor: '#fff', borderRadius: 4,
  },
  completionHint: {
    color: 'rgba(255,255,255,0.9)', fontSize: 11, lineHeight: 16,
  },

  // Section
  section: { padding: 15, paddingBottom: 0 },
  sectionTitle: {
    fontSize: 16, fontWeight: 'bold', color: '#2c3e50', marginBottom: 12,
  },
  sectionHeaderRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  sectionCount: { fontSize: 12, color: '#95a5a6', fontWeight: '600' },

  // Analytics
  analyticsRow: {
    flexDirection: 'row', backgroundColor: '#fff',
    borderRadius: 12, padding: 14, justifyContent: 'space-around',
    elevation: 2,
  },
  analyticsItem: { alignItems: 'center' },
  analyticsIcon: { fontSize: 20, marginBottom: 4 },
  analyticsValue: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  analyticsLabel: { fontSize: 10, color: '#95a5a6', marginTop: 2 },

  // Portfolio grid
  portfolioGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  portfolioCard: {
    width: '48%', backgroundColor: '#fff',
    borderRadius: 12, padding: 14, marginBottom: 10,
    alignItems: 'center', elevation: 2,
  },
  cardIconCircle: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  cardIcon: { fontSize: 20 },
  cardCount: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50' },
  cardLabel: { fontSize: 11, color: '#95a5a6', marginTop: 2 },

  // Actions
  actionCard: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff', borderRadius: 12,
    padding: 14, marginBottom: 8, elevation: 1,
  },
  actionLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  actionIcon: { fontSize: 24, marginRight: 12 },
  actionTitle: { fontSize: 14, fontWeight: '600', color: '#2c3e50' },
  actionSubtitle: { fontSize: 11, color: '#95a5a6', marginTop: 2 },
  actionArrow: { fontSize: 24, color: '#bdc3c7', fontWeight: '300' },
});

export default HomeScreen;