import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// Auth Screens
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';

// Main Screens
import HomeScreen from './src/screens/HomeScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import ProjectsScreen from './src/screens/ProjectsScreen';
import SkillsScreen from './src/screens/SkillsScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import AddProjectScreen from './src/screens/AddProjectScreen';
import AddSkillScreen from './src/screens/AddSkillScreen';
import ShareScreen from './src/screens/ShareScreen';

// Portfolio Screens
import EducationScreen from './src/screens/EducationScreen';
import AddEditEducationScreen from './src/screens/AddEditEducationScreen';
import ExperienceScreen from './src/screens/ExperienceScreen';
import AddEditExperienceScreen from './src/screens/AddEditExperienceScreen';
import CertificationsScreen from './src/screens/CertificationsScreen';
import AddEditCertificationScreen from './src/screens/AddEditCertificationScreen';
import AchievementsScreen from './src/screens/AchievementsScreen';
import AddEditAchievementScreen from './src/screens/AddEditAchievementScreen';
import LanguagesScreen from './src/screens/LanguagesScreen';
import SocialMediaScreen from './src/screens/SocialMediaScreen';
import PortfolioStatsScreen from './src/screens/PortfolioStatsScreen';
import EquipmentListScreen from './src/screens/EquipmentListScreen';
import EquipmentDetailScreen from './src/screens/EquipmentDetailScreen';
import BookEquipmentScreen from './src/screens/BookEquipmentScreen';
import MyReservationsScreen from './src/screens/MyReservationsScreen';
import ConversationsScreen from './src/screens/ConversationsScreen';
import ChatScreen from './src/screens/ChatScreen';
import NewMessageScreen from './src/screens/NewMessageScreen';

// Career Screens
import JobListingsScreen from './src/screens/JobListingsScreen';
import JobDetailScreen from './src/screens/JobDetailScreen';
import ApplyJobScreen from './src/screens/ApplyJobScreen';
import MyApplicationsScreen from './src/screens/MyApplicationsScreen';

// Admin Screens
import AdminDashboardScreen from './src/screens/admin/AdminDashboardScreen';
import AdminStudentsScreen from './src/screens/admin/AdminStudentsScreen';
import AdminTradesScreen from './src/screens/admin/AdminTradesScreen';
import AdminCoursesScreen from './src/screens/admin/AdminCoursesScreen';
import AdminEquipmentScreen from './src/screens/admin/AdminEquipmentScreen';
import AdminReservationsScreen from './src/screens/admin/AdminReservationsScreen';
import AdminPartnersScreen from './src/screens/admin/AdminPartnersScreen';
import AdminJobsScreen from './src/screens/admin/AdminJobsScreen';
import AdminApplicationsScreen from './src/screens/admin/AdminApplicationsScreen';
import AdminVerificationsScreen from './src/screens/admin/AdminVerificationsScreen';
import AdminSettingsScreen from './src/screens/admin/AdminSettingsScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const CareerStack = createStackNavigator();
const AdminStack = createStackNavigator();

// ============ CAREER STACK ============
function CareerStackScreen() {
  return (
    <CareerStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#3498db' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <CareerStack.Screen name="JobListings" component={JobListingsScreen} options={{ title: 'Job Opportunities' }} />
      <CareerStack.Screen name="JobDetail" component={JobDetailScreen} options={{ title: 'Job Details' }} />
      <CareerStack.Screen name="ApplyJob" component={ApplyJobScreen} options={{ title: 'Apply for Job' }} />
      <CareerStack.Screen name="MyApplications" component={MyApplicationsScreen} options={{ title: 'My Applications' }} />
    </CareerStack.Navigator>
  );
}

// ============ ADMIN STACK ============
function AdminTabs() {
  return (
    <AdminStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#1a1a2e' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      }}
    >
      <AdminStack.Screen
        name="AdminDashboard"
        component={AdminDashboardScreen}
        options={{ title: '🛡️ Admin Panel' }}
      />
       <AdminStack.Screen 
       name="AdminStudents" 
       component={AdminStudentsScreen}
        options={{ title: 'Students' }} />
      <AdminStack.Screen 
      name="AdminTrades" 
      component={AdminTradesScreen} 
      options={{ title: 'Trade Categories' }} />

      <AdminStack.Screen 
      name="AdminCourses" 
      component={AdminCoursesScreen} 
      options={{ title: 'Courses' }} />

      <AdminStack.Screen 
      name="AdminEquipment" 
      component={AdminEquipmentScreen} 
      options={{ title: 'Equipment' }} />

      <AdminStack.Screen 
      name="AdminReservations" 
      component={AdminReservationsScreen} 
      options={{ title: 'Equipment Reservations' }} />

      <AdminStack.Screen 
      name="AdminPartners"
       component={AdminPartnersScreen}
        options={{ title: 'Industry Partners' }} />

      <AdminStack.Screen 
      name="AdminJobs" 
      component={AdminJobsScreen} 
      options={{ title: 'Job Listings' }} />

      <AdminStack.Screen 
      name="AdminApplications" 
      component={AdminApplicationsScreen} 
      options={{ title: 'Job Applications' }} />

      <AdminStack.Screen 
      name="AdminCertifications" 
      component={AdminVerificationsScreen}
       options={{ title: 'Verify Certifications' }} />

      <AdminStack.Screen 
      name="AdminSettings"
       component={AdminSettingsScreen} 
       options={{ title: 'System Settings' }} />
 


    </AdminStack.Navigator>
  );
}

// ============ MAIN TABS ============
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'Home') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Projects') iconName = focused ? 'folder' : 'folder-outline';
          else if (route.name === 'Skills') iconName = focused ? 'bulb' : 'bulb-outline';
          else if (route.name === 'Career') iconName = focused ? 'briefcase' : 'briefcase-outline';
          else if (route.name === 'Profile') iconName = focused ? 'person' : 'person-outline';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#3498db',
        tabBarInactiveTintColor: 'gray',
        headerStyle: { backgroundColor: '#3498db' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold' },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Projects" component={ProjectsScreen} />
      <Tab.Screen name="Skills" component={SkillsScreen} />
      <Tab.Screen name="Career" component={CareerStackScreen} options={{ headerShown: false }} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// ============ APP ============
export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        initialRouteName="Login"
        screenOptions={{
          headerStyle: { backgroundColor: '#3498db' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
        }}
      >
        {/* Auth */}
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ headerShown: false }} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} options={{ title: 'Forgot Password' }} />
        <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} options={{ title: 'Reset Password' }} />

        {/* Main App */}
        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />

        {/* Profile & Settings */}
        <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
        <Stack.Screen name="AddProject" component={AddProjectScreen} options={{ title: 'Add Project' }} />
        <Stack.Screen name="AddSkill" component={AddSkillScreen} options={{ title: 'Add Skill' }} />
        <Stack.Screen name="Share" component={ShareScreen} options={{ title: 'Share Portfolio' }} />

        {/* Portfolio Screens */}
        <Stack.Screen name="Education" component={EducationScreen} options={{ title: 'Education' }} />
        <Stack.Screen name="AddEditEducation" component={AddEditEducationScreen} options={{ title: 'Add Education' }} />
        <Stack.Screen name="Experience" component={ExperienceScreen} options={{ title: 'Work Experience' }} />
        <Stack.Screen name="AddEditExperience" component={AddEditExperienceScreen} options={{ title: 'Add Experience' }} />
        <Stack.Screen name="Certifications" component={CertificationsScreen} options={{ title: 'Certifications' }} />
        <Stack.Screen name="AddEditCertification" component={AddEditCertificationScreen} options={{ title: 'Add Certification' }} />
        <Stack.Screen name="Achievements" component={AchievementsScreen} options={{ title: 'Achievements' }} />
        <Stack.Screen name="AddEditAchievement" component={AddEditAchievementScreen} options={{ title: 'Add Achievement' }} />
        <Stack.Screen name="Languages" component={LanguagesScreen} options={{ title: 'Languages' }} />
        <Stack.Screen name="SocialMedia" component={SocialMediaScreen} options={{ title: 'Social Media' }} />
        <Stack.Screen name="PortfolioStats" component={PortfolioStatsScreen} options={{ title: 'Portfolio Stats' }} />
        <Stack.Screen name="EquipmentList" component={EquipmentListScreen} options={{ title: 'Equipment' }} />
        <Stack.Screen name="EquipmentDetail" component={EquipmentDetailScreen} options={{ title: 'Equipment Details' }} />
        <Stack.Screen name="BookEquipment" component={BookEquipmentScreen} options={{ title: 'Book Equipment' }} />
        <Stack.Screen name="MyReservations" component={MyReservationsScreen} options={{ title: 'My Reservations' }} />
        <Stack.Screen name="Conversations" component={ConversationsScreen} options={{ title: 'Messages' }} />
        <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
        <Stack.Screen name="NewMessage" component={NewMessageScreen} options={{ title: 'New Message' }} />


        {/* Admin */}
        <Stack.Screen name="AdminTabs" component={AdminTabs} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}