import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ImageBackground,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Linking,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/apiService';

const ProfileScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [counts, setCounts] = useState({
    education: 0,
    experience: 0,
    skills: 0,
    projects: 0,
    certifications: 0,
    achievements: 0,
    languages: 0,
    social_media: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadProfile = async () => {
    try {
      const userData = await AsyncStorage.getItem('user');
      if (!userData) {
        setLoading(false);
        return;
      }

      const parsed = JSON.parse(userData);
      const [profile, portfolioCounts] = await Promise.all([
        api.getProfile(parsed.id),
        api.getPortfolioItemCounts(),
      ]);

      if (profile) {
        setUser(profile);
        setCounts({
          education: profile.education?.length || 0,
          experience: profile.experience?.length || 0,
          skills: profile.skills?.length || 0,
          projects: profile.projects?.length || 0,
          certifications: portfolioCounts.certifications,
          achievements: portfolioCounts.achievements,
          languages: portfolioCounts.languages,
          social_media: portfolioCounts.social_media,
        });
      } else {
        setUser(parsed);
      }
    } catch (error) {
      console.error('Profile load error:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadProfile();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadProfile();
  };

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try { await api.logout(); } catch (e) {}
            await AsyncStorage.multiRemove(['token', 'user', 'adminToken', 'admin']);
            navigation.replace('Login');
          },
        },
      ]
    );
  };

  // for opening external links
  const openLink = (url) => {
    if (!url) return;
    const full = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(full).catch(() => {});
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#3498db" />
      </View>
    );
  }

  const totalItems = Object.values(counts).reduce((sum, v) => sum + v, 0);

  const StatBadge = ({ icon, count, label }) => (
    <View style={styles.statBadge}>
      <Text style={styles.statBadgeIcon}>{icon}</Text>
      <Text style={styles.statBadgeValue}>{count}</Text>
      <Text style={styles.statBadgeLabel}>{label}</Text>
    </View>
  );

  const SectionButton = ({ icon, title, subtitle, count, onPress, color }) => (
    <TouchableOpacity style={styles.sectionBtn} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.sectionIconCircle, { backgroundColor: color + '20' }]}>
        <Text style={styles.sectionIcon}>{icon}</Text>
      </View>
      <View style={styles.sectionContent}>
        <Text style={styles.sectionBtnTitle}>{title}</Text>
        <Text style={styles.sectionBtnSubtitle}>{subtitle}</Text>
      </View>
      {count !== undefined && (
        <View style={[styles.sectionCountBadge, { backgroundColor: color }]}>
          <Text style={styles.sectionCountText}>{count}</Text>
        </View>
      )}
      <Text style={styles.sectionArrow}>›</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* ═══ COVER BANNER ═══ */}
      <ImageBackground
        source={user?.cover_image ? { uri: user.cover_image } : undefined}
        style={styles.coverBanner}
        imageStyle={styles.coverImage}
      >
        {!user?.cover_image && <View style={styles.coverFallback} />}
        <View style={styles.coverOverlay} />
        <TouchableOpacity
          style={styles.editCoverButton}
          onPress={() => navigation.navigate('EditProfile', { user, focusCover: true })}
          activeOpacity={0.85}
        >
          <Text style={styles.editCoverText}>📷  Edit cover</Text>
        </TouchableOpacity>
      </ImageBackground>

      {/* ═══ PROFILE HEADER ═══ */}
      <View style={styles.profileHeader}>
        {user?.profile_image ? (
          <Image source={{ uri: user.profile_image }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarText}>
              {user?.name?.charAt(0) || '?'}
            </Text>
          </View>
        )}

        <Text style={styles.name}>{user?.name || 'Student'}</Text>
        <Text style={styles.studentId}>{user?.student_id}</Text>

        {user?.department && (
          <View style={styles.departmentBadge}>
            <Text style={styles.departmentText}>🎓 {user.department}</Text>
          </View>
        )}

        {user?.year && (
          <Text style={styles.yearText}>Year: {user.year}</Text>
        )}
      </View>

      {/* ═══ STATS BAR ═══ */}
      <View style={styles.statsBar}>
        <StatBadge icon="📚" count={totalItems} label="Items" />
        <View style={styles.statDivider} />
        <StatBadge icon="👁️" count={0} label="Views" />
        <View style={styles.statDivider} />
        <StatBadge icon="🔗" count={counts.social_media} label="Links" />
      </View>

      {/* ═══ BIO ═══ */}
      {user?.bio && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>📝 About Me</Text>
          <Text style={styles.bioText}>{user.bio}</Text>
        </View>
      )}

      {/* ═══ CONTACT ═══ */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>📞 Contact Information</Text>
        {user?.email && (
          <TouchableOpacity
            style={styles.contactRow}
            onPress={() => openLink(`mailto:${user.email}`)}
          >
            <Text style={styles.contactIcon}>📧</Text>
            <Text style={styles.contactText}>{user.email}</Text>
          </TouchableOpacity>
        )}
        {user?.phone && (
          <TouchableOpacity
            style={styles.contactRow}
            onPress={() => openLink(`tel:${user.phone}`)}
          >
            <Text style={styles.contactIcon}>📱</Text>
            <Text style={styles.contactText}>{user.phone}</Text>
          </TouchableOpacity>
        )}
        {user?.address && (
          <View style={styles.contactRow}>
            <Text style={styles.contactIcon}>📍</Text>
            <Text style={styles.contactText}>{user.address}</Text>
          </View>
        )}
      </View>

      {/* ═══ PORTFOLIO SECTIONS ═══ */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>📁 My Portfolio</Text>

        <SectionButton
          icon="🎓" title="Education" subtitle="Schools & qualifications"
          count={counts.education} color="#3498db"
          onPress={() => navigation.navigate('Education')}
        />
        <SectionButton
          icon="💼" title="Work Experience" subtitle="Internships & jobs"
          count={counts.experience} color="#f39c12"
          onPress={() => navigation.navigate('Experience')}
        />
        <SectionButton
          icon="⚡" title="Skills" subtitle="Technical & soft skills"
          count={counts.skills} color="#27ae60"
          onPress={() => navigation.navigate('Skills')}
        />
        <SectionButton
          icon="📁" title="Projects" subtitle="Practical work"
          count={counts.projects} color="#9b59b6"
          onPress={() => navigation.navigate('Projects')}
        />
        <SectionButton
          icon="📜" title="Certifications" subtitle="Trade tests & credentials"
          count={counts.certifications} color="#e67e22"
          onPress={() => navigation.navigate('Certifications')}
        />
        <SectionButton
          icon="🏆" title="Achievements" subtitle="Awards & recognitions"
          count={counts.achievements} color="#e74c3c"
          onPress={() => navigation.navigate('Achievements')}
        />
        <SectionButton
          icon="🗣️" title="Languages" subtitle="Spoken & written languages"
          count={counts.languages} color="#16a085"
          onPress={() => navigation.navigate('Languages')}
        />
        <SectionButton
          icon="🔗" title="Social Media" subtitle="GitHub, LinkedIn & more"
          count={counts.social_media} color="#2980b9"
          onPress={() => navigation.navigate('SocialMedia')}
        />
      </View>

      {/* ═══ ACTIONS ═══ */}
      <View style={styles.actionsContainer}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => navigation.navigate('EditProfile', { user })}
        >
          <Text style={styles.editButtonText}>✏️ Edit Profile</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.shareButton}
          onPress={() => navigation.navigate('Share')}
        >
          <Text style={styles.shareButtonText}>📤 Share Portfolio</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleLogout}
        >
          <Text style={styles.logoutButtonText}>🚪 Logout</Text>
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

  // Cover banner
  coverBanner: {
    height: 190,
    backgroundColor: '#234b70',
    position: 'relative',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    padding: 12,
  },
  coverImage: { resizeMode: 'cover' },
  coverFallback: { ...StyleSheet.absoluteFillObject, backgroundColor: '#27658e' },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(4, 20, 35, 0.2)',
  },
  editCoverButton: {
    zIndex: 1,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: 'rgba(10, 24, 38, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editCoverText: { color: '#fff', fontSize: 12, fontWeight: '700' },

  // Profile header
  profileHeader: {
    alignItems: 'center',
    marginTop: -50,
    marginBottom: 16,
  },
  avatar: {
    width: 100, height: 100, borderRadius: 50,
    borderWidth: 4, borderColor: '#fff',
    backgroundColor: '#fff',
  },
  avatarPlaceholder: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: '#3498db',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 4, borderColor: '#fff',
  },
  avatarText: { color: '#fff', fontSize: 38, fontWeight: 'bold' },
  name: {
    fontSize: 22, fontWeight: 'bold', color: '#2c3e50',
    marginTop: 12,
  },
  studentId: { fontSize: 13, color: '#7f8c8d', marginTop: 2 },
  departmentBadge: {
    backgroundColor: '#e8f4fd',
    paddingHorizontal: 12, paddingVertical: 5,
    borderRadius: 14, marginTop: 8,
  },
  departmentText: { fontSize: 12, color: '#3498db', fontWeight: '600' },
  yearText: { fontSize: 12, color: '#95a5a6', marginTop: 6 },

  // Stats bar
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 15,
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    elevation: 2,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statBadge: { alignItems: 'center', flex: 1 },
  statBadgeIcon: { fontSize: 18, marginBottom: 4 },
  statBadgeValue: { fontSize: 18, fontWeight: 'bold', color: '#2c3e50' },
  statBadgeLabel: { fontSize: 10, color: '#95a5a6', marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: '#ecf0f1' },

  // Card
  card: {
    backgroundColor: '#fff',
    marginHorizontal: 15,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 15, fontWeight: 'bold', color: '#2c3e50',
    marginBottom: 12,
  },
  bioText: {
    fontSize: 14, color: '#555', lineHeight: 22,
  },

  // Contact
  contactRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 8,
  },
  contactIcon: { fontSize: 18, marginRight: 12, width: 24 },
  contactText: { fontSize: 14, color: '#3498db', flex: 1 },

  // Section buttons
  sectionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  sectionIconCircle: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  sectionIcon: { fontSize: 20 },
  sectionContent: { flex: 1 },
  sectionBtnTitle: {
    fontSize: 14, fontWeight: '600', color: '#2c3e50',
  },
  sectionBtnSubtitle: {
    fontSize: 11, color: '#95a5a6', marginTop: 2,
  },
  sectionCountBadge: {
    minWidth: 24, height: 24, borderRadius: 12,
    paddingHorizontal: 6,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 8,
  },
  sectionCountText: {
    color: '#fff', fontSize: 11, fontWeight: 'bold',
  },
  sectionArrow: {
    fontSize: 22, color: '#bdc3c7', fontWeight: '300',
  },

  // Actions
  actionsContainer: {
    padding: 15, paddingTop: 5,
  },
  editButton: {
    backgroundColor: '#27ae60',
    padding: 15, borderRadius: 10, alignItems: 'center',
    marginBottom: 10, elevation: 3,
  },
  editButtonText: {
    color: '#fff', fontSize: 16, fontWeight: 'bold',
  },
  shareButton: {
    backgroundColor: '#9b59b6',
    padding: 15, borderRadius: 10, alignItems: 'center',
    marginBottom: 10, elevation: 3,
  },
  shareButtonText: {
    color: '#fff', fontSize: 16, fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#e74c3c',
    padding: 15, borderRadius: 10, alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff', fontSize: 16, fontWeight: 'bold',
  },
});

export default ProfileScreen;