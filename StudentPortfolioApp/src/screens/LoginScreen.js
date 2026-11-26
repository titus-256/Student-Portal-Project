import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  ImageBackground,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/apiService';

const BACKGROUND_IMAGE = 'https://images.unsplash.com/photo-1562774053-701939374585?ixlib=rb-4.0.3&auto=format&fit=crop&w=1920&q=80';

// ═════════════════════════════════════════════
// VALIDATION RULES
// ═════════════════════════════════════════════

const validateEmail = (value) => {
  const v = value.trim();
  if (!v) return 'Email is required';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return 'Enter a valid email';
  return null;
};

const validatePassword = (value) => {
  if (!value) return 'Password is required';
  if (value.length < 6) return 'Password is too short';
  return null;
};

// ═════════════════════════════════════════════
// COMPONENT
// ═════════════════════════════════════════════

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  // ── Update email with live validation ──
  const updateEmail = (value) => {
    setEmail(value);
    setTouched((prev) => ({ ...prev, email: true }));
    setErrors((prev) => ({ ...prev, email: validateEmail(value) }));
  };

  // ── Update password with live validation ──
  const updatePassword = (value) => {
    setPassword(value);
    setTouched((prev) => ({ ...prev, password: true }));
    setErrors((prev) => ({ ...prev, password: validatePassword(value) }));
  };

  // ── Submit ──
  const handleLogin = async () => {
    // Validate both fields
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(password);

    if (emailErr || passwordErr) {
      setErrors({ email: emailErr, password: passwordErr });
      setTouched({ email: true, password: true });
      Alert.alert('Please Fix Errors', 'Check the highlighted fields');
      return;
    }

    setLoading(true);
    try {
      const response = await api.login(email.trim().toLowerCase(), password);

      if (response.success) {
        const payload = response.data;
        const userData = payload?.user
          || payload?.student
          || payload?.admin
          || response.user
          || response.student
          || response.admin
          || (payload?.role ? payload : null)
          || (response.token ? response : null);
        const token = payload?.token || response.token || userData?.token;

        if (!userData || !token) {
          if (__DEV__) console.error('❌ Unexpected login response:', response);
          throw new Error('Login succeeded, but the API returned an unexpected response format. Check the login response in the Metro logs.');
        }

        const normalizedUser = { ...userData, token };

        // Clear any previous session
        await AsyncStorage.multiRemove(['token', 'user', 'adminToken', 'admin']);

        if (normalizedUser.role === 'admin') {
          await AsyncStorage.setItem('adminToken', token);
          await AsyncStorage.setItem('admin', JSON.stringify(normalizedUser));
          if (__DEV__) console.log('👑 Admin login:', normalizedUser.name);
          navigation.replace('AdminTabs');
        } else {
          await AsyncStorage.setItem('token', token);
          await AsyncStorage.setItem('user', JSON.stringify(normalizedUser));
          if (__DEV__) console.log('🎓 Student login:', normalizedUser.name);
          navigation.replace('Main');
        }
      } else {
        Alert.alert('Login Failed', response.error || 'Invalid credentials');
      }
    } catch (error) {
      // Friendlier error messages based on status
      const message = error.message || 'Network error';

      if (message.includes('Too many failed attempts')) {
        Alert.alert('Account Locked', 'Too many failed login attempts. Please try again in 15 minutes.');
      } else if (message.includes('suspended')) {
        Alert.alert('Account Suspended', 'Your account has been suspended. Contact administration.');
      } else if (message.includes('Invalid email or password')) {
        Alert.alert('Login Failed', 'Invalid email or password');
      } else if (message.includes('timed out')) {
        Alert.alert('Connection Timeout', 'Check your internet connection and try again.');
      } else {
        Alert.alert('Login Failed', message);
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Field wrapper with error styling ──
  const getFieldStyle = (fieldKey) => {
    const base = [styles.input];
    if (touched[fieldKey] && errors[fieldKey]) {
      base.push(styles.inputError);
    } else if (touched[fieldKey] && !errors[fieldKey] && (fieldKey === 'email' ? email : password)) {
      base.push(styles.inputValid);
    }
    return base;
  };

  return (
    <ImageBackground
      source={{ uri: BACKGROUND_IMAGE }}
      style={styles.backgroundImage}
      resizeMode="cover"
      blurRadius={2}
    >
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.overlay}>
          <View style={styles.formContainer}>
            {/* ── LOGO ── */}
            <View style={styles.logoContainer}>
              <View style={styles.logoCircle}>
                <Text style={styles.logoText}>🎓</Text>
              </View>
              <Text style={styles.universityName}>SmearView Vocational School</Text>
              <Text style={styles.universityMotto}>Excellence in Education</Text>
              <Text style={styles.universityMotto}>
                We equip you with Skills required in any Industry
              </Text>
            </View>

            <Text style={styles.title}>Student Portfolio</Text>
            <Text style={styles.subtitle}>Login to continue</Text>

            {/* ── CARD ── */}
            <View style={styles.card}>
              {/* EMAIL */}
              <TextInput
                style={getFieldStyle('email')}
                placeholder="Email"
                placeholderTextColor="#999"
                value={email}
                onChangeText={updateEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {touched.email && errors.email && (
                <Text style={styles.errorText}>⚠ {errors.email}</Text>
              )}

              {/* PASSWORD */}
              <View style={styles.passwordContainer}>
                <TextInput
                  style={[getFieldStyle('password'), styles.passwordInput]}
                  placeholder="Password"
                  placeholderTextColor="#999"
                  value={password}
                  onChangeText={updatePassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
                </TouchableOpacity>
              </View>
              {touched.password && errors.password && (
                <Text style={styles.errorText}>⚠ {errors.password}</Text>
              )}

              {/* LOGIN BUTTON */}
              <TouchableOpacity
                style={[styles.loginButton, loading && styles.loginButtonDisabled]}
                onPress={handleLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.loginButtonText}>Login</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={() => navigation.navigate('ForgotPassword')}>
                <Text style={styles.forgotLink}>Forgot Password?</Text>
              </TouchableOpacity>
            </View>

            {/* REGISTER LINK */}
            <TouchableOpacity onPress={() => navigation.navigate('Register')}>
              <Text style={styles.registerLink}>
                Don't have an account?{' '}
                <Text style={styles.registerHighlight}>Register</Text>
              </Text>
            </TouchableOpacity>

            {/* FOOTER */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                © 2026 SmearView Vocational School • Student Portfolio
              </Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </ImageBackground>
  );
};

// ═════════════════════════════════════════════
// STYLES
// ═════════════════════════════════════════════

const styles = StyleSheet.create({
  backgroundImage: { flex: 1, width: '100%', height: '100%' },
  container: { flex: 1 },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
  },
  formContainer: { paddingHorizontal: 25, paddingVertical: 30 },

  // ── Logo ──
  logoContainer: { alignItems: 'center', marginBottom: 20 },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    marginBottom: 8,
  },
  logoText: { fontSize: 40 },
  universityName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 1,
  },
  universityMotto: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    letterSpacing: 2,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 2,
  },

  // ── Titles ──
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 5,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    marginBottom: 25,
  },

  // ── Card ──
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },

  // ── Inputs ──
  input: {
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
    padding: 15,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
    fontSize: 16,
    color: '#2d3436',
  },
  inputError: {
    borderColor: '#e74c3c',
    borderWidth: 2,
    backgroundColor: '#fff5f5',
  },
  inputValid: {
    borderColor: '#27ae60',
    borderWidth: 2,
  },
  errorText: {
    color: '#e74c3c',
    fontSize: 12,
    marginBottom: 10,
    marginLeft: 4,
    fontWeight: '500',
  },

  // ── Password ──
  passwordContainer: { position: 'relative' },
  passwordInput: { paddingRight: 50, marginBottom: 8 },
  eyeButton: { position: 'absolute', right: 15, top: 15, padding: 5 },
  eyeText: { fontSize: 20 },

  // ── Button ──
  loginButton: {
    backgroundColor: '#3498db',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#3498db',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  loginButtonDisabled: { opacity: 0.6 },
  loginButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },

  // ── Links ──
  forgotLink: {
    color: '#3498db',
    textAlign: 'center',
    marginTop: 15,
    fontSize: 14,
    fontWeight: '500',
  },
  registerLink: {
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginTop: 18,
    fontSize: 15,
  },
  registerHighlight: { color: '#fff', fontWeight: 'bold' },

  // ── Footer ──
  footer: { marginTop: 20, alignItems: 'center' },
  footerText: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 11,
    letterSpacing: 0.5,
  },
});

export default LoginScreen;