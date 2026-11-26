import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/apiService';

// ═════════════════════════════════════════════
// VALIDATION RULES
// ═════════════════════════════════════════════

const validators = {
  name: (v) => {
    const s = v.trim();
    if (!s) return 'Full name is required';
    if (s.length < 5) return 'Name must be at least 5 characters';
    if (/\d/.test(s)) return 'Name cannot contain numbers';
    if (!/^[a-zA-Z\s'-]+$/.test(s)) return 'Name can only contain letters, spaces, hyphens, apostrophes';
    return null;
  },
  email: (v) => {
    const s = v.trim();
    if (!s) return 'Email is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return 'Enter a valid email (e.g., name@example.com)';
    return null;
  },
  password: (v) => {
    if (!v) return 'Password is required';
    if (v.length < 8) return 'At least 8 characters';
    if (!/[A-Z]/.test(v)) return 'Needs an uppercase letter';
    if (!/[a-z]/.test(v)) return 'Needs a lowercase letter';
    if (!/[0-9]/.test(v)) return 'Needs a number';
    if (!/[^A-Za-z0-9]/.test(v)) return 'Needs a special character (!@#$%^&*)';
    return null;
  },
  student_id: (v) => {
    const s = v.trim();
    if (!s) return 'Student ID is required';
    if (s.length < 4) return 'Must be at least 4 characters';
    if (!/^[A-Za-z0-9-]+$/.test(s)) return 'Only letters, numbers, hyphens allowed';
    return null;
  },
  department: (v) => {
    const s = v.trim();
    if (!s) return null; // optional
    if (/\d/.test(s)) return 'Department cannot contain numbers';
    if (!/^[a-zA-Z\s&.-]+$/.test(s)) return 'Invalid characters';
    return null;
  },
  year: (v) => {
    const s = v.trim();
    if (!s) return null; // optional
    if (!/^(year\s*)?[1-7]$/i.test(s)) return 'Year must be 1-7 (e.g., 3 or Year 3)';
    return null;
  },
  bio: (v) => {
    if (v && v.length > 1000) return 'Bio cannot exceed 1000 characters';
    return null;
  },
};

// ═════════════════════════════════════════════
// COMPONENT
// ═════════════════════════════════════════════

const RegisterScreen = ({ navigation }) => {
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', student_id: '',
    department: '', year: '', bio: '',
  });
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // ── Update field + validate live ──
  const update = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    setTouched((prev) => ({ ...prev, [key]: true }));

    if (validators[key]) {
      const err = validators[key](value);
      setErrors((prev) => ({ ...prev, [key]: err }));
    }
  };

  // ── Check if form is valid ──
  const isFormValid = () => {
    const required = ['name', 'email', 'password', 'student_id'];
    for (const key of required) {
      if (!formData[key] || validators[key](formData[key])) return false;
    }
    return true;
  };

  // ── Password strength meter ──
  const getPasswordStrength = () => {
    const p = formData.password;
    const checks = {
      length: p.length >= 8,
      upper: /[A-Z]/.test(p),
      lower: /[a-z]/.test(p),
      num: /[0-9]/.test(p),
      special: /[^A-Za-z0-9]/.test(p),
    };
    const score = Object.values(checks).filter(Boolean).length;
    let label = 'Weak', color = '#e74c3c';
    if (score >= 4) { label = 'Strong'; color = '#27ae60'; }
    else if (score >= 3) { label = 'Medium'; color = '#f39c12'; }
    return { checks, score, label, color, percent: (score / 5) * 100 };
  };

  // ── Submit ──
  const handleRegister = async () => {
    // Validate all fields
    const newErrors = {};
    Object.keys(validators).forEach((key) => {
      const err = validators[key](formData[key]);
      if (err) newErrors[key] = err;
    });

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setTouched({
        name: true, email: true, password: true,
        student_id: true, department: true, year: true, bio: true,
      });
      Alert.alert('Please Fix Errors', 'Check the highlighted fields');
      return;
    }

    setLoading(true);
    try {
      const response = await api.register(formData);

      if (response.success) {
        await AsyncStorage.setItem('token', response.data.token);
        await AsyncStorage.setItem('user', JSON.stringify(response.data));
        Alert.alert('Success', 'Registration successful!');
        navigation.replace('Main');
      } else {
        Alert.alert('Error', response.message || 'Registration failed');
      }
    } catch (error) {
      // Server-side field errors
      if (error.fields) {
        setErrors(error.fields);
        const newTouched = {};
        Object.keys(error.fields).forEach((k) => newTouched[k] = true);
        setTouched(newTouched);
        Alert.alert('Please Fix Errors', 'Some fields are invalid');
      } else {
        Alert.alert('Registration Failed', error.message || 'Network error');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Field component ──
  const Field = ({ label, fieldKey, icon, children, showError }) => (
    <View style={styles.fieldWrap}>
      {label && <Text style={styles.fieldLabel}>{label}</Text>}
      <View style={[
        styles.inputWrapper,
        touched[fieldKey] && errors[fieldKey] && styles.inputWrapperError,
        touched[fieldKey] && !errors[fieldKey] && formData[fieldKey] && styles.inputWrapperValid,
      ]}>
        {children}
      </View>
      {showError && touched[fieldKey] && errors[fieldKey] && (
        <Text style={styles.errorText}>⚠ {errors[fieldKey]}</Text>
      )}
    </View>
  );

  const pw = getPasswordStrength();
  const formValid = isFormValid();

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Join Student Portfolio</Text>

        {/* NAME */}
        <Field label="Full Name *" fieldKey="name" showError>
          <TextInput
            style={styles.input}
            placeholder="e.g., Ecepa George"
            placeholderTextColor="#999"
            value={formData.name}
            onChangeText={(t) => update('name', t)}
            autoCapitalize="words"
          />
        </Field>

        {/* EMAIL */}
        <Field label="Email *" fieldKey="email" showError>
          <TextInput
            style={styles.input}
            placeholder="e.g., name@example.com"
            placeholderTextColor="#999"
            value={formData.email}
            onChangeText={(t) => update('email', t)}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </Field>

        {/* PASSWORD */}
        <Field label="Password *" fieldKey="password" showError>
          <View style={styles.passwordRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Min 8 chars"
              placeholderTextColor="#999"
              value={formData.password}
              onChangeText={(t) => update('password', t)}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
            />
            <TouchableOpacity
              style={styles.eyeBtn}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Text style={styles.eyeText}>{showPassword ? '🙈' : '👁️'}</Text>
            </TouchableOpacity>
          </View>
        </Field>

        {/* Password strength meter */}
        {formData.password.length > 0 && (
          <View style={styles.strengthBox}>
            <View style={styles.strengthBar}>
              <View style={[styles.strengthFill, {
                width: `${pw.percent}%`,
                backgroundColor: pw.color,
              }]} />
            </View>
            <Text style={[styles.strengthLabel, { color: pw.color }]}>
              {pw.label} ({pw.score}/5)
            </Text>
            <View style={styles.rulesBox}>
              <Text style={[styles.rule, pw.checks.length && styles.ruleOk]}>
                {pw.checks.length ? '✅' : '⬜'} 8+ characters
              </Text>
              <Text style={[styles.rule, pw.checks.upper && styles.ruleOk]}>
                {pw.checks.upper ? '✅' : '⬜'} Uppercase letter
              </Text>
              <Text style={[styles.rule, pw.checks.lower && styles.ruleOk]}>
                {pw.checks.lower ? '✅' : '⬜'} Lowercase letter
              </Text>
              <Text style={[styles.rule, pw.checks.num && styles.ruleOk]}>
                {pw.checks.num ? '✅' : '⬜'} Number
              </Text>
              <Text style={[styles.rule, pw.checks.special && styles.ruleOk]}>
                {pw.checks.special ? '✅' : '⬜'} Special character
              </Text>
            </View>
          </View>
        )}

        {/* STUDENT ID */}
        <Field label="Student ID *" fieldKey="student_id" showError>
          <TextInput
            style={styles.input}
            placeholder="e.g., STU001 or 2401002345"
            placeholderTextColor="#999"
            value={formData.student_id}
            onChangeText={(t) => update('student_id', t)}
            autoCapitalize="characters"
            autoCorrect={false}
          />
        </Field>

        {/* DEPARTMENT */}
        <Field label="Department (optional)" fieldKey="department" showError>
          <TextInput
            style={styles.input}
            placeholder="e.g., Computer Science"
            placeholderTextColor="#999"
            value={formData.department}
            onChangeText={(t) => update('department', t)}
            autoCapitalize="words"
          />
        </Field>

        {/* YEAR */}
        <Field label="Year (optional)" fieldKey="year" showError>
          <TextInput
            style={styles.input}
            placeholder="e.g., Year 3 or 3"
            placeholderTextColor="#999"
            value={formData.year}
            onChangeText={(t) => update('year', t)}
          />
        </Field>

        {/* BIO */}
        <Field label="Bio (optional)" fieldKey="bio" showError>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Tell us about yourself..."
            placeholderTextColor="#999"
            value={formData.bio}
            onChangeText={(t) => update('bio', t)}
            multiline
            numberOfLines={3}
            maxLength={1000}
          />
        </Field>
        {formData.bio.length > 0 && (
          <Text style={styles.charCount}>{formData.bio.length}/1000</Text>
        )}

        {/* SUBMIT */}
        <TouchableOpacity
          style={[styles.registerButton, !formValid && styles.registerButtonDisabled]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.registerButtonText}>Register</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.loginLink}>Already have an account? Login</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { padding: 25, paddingTop: 30, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#7f8c8d', textAlign: 'center', marginBottom: 20 },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  inputWrapper: {
    backgroundColor: '#fff', borderRadius: 8,
    borderWidth: 1, borderColor: '#ddd',
    paddingHorizontal: 4,
  },
  inputWrapperError: { borderColor: '#e74c3c', borderWidth: 2, backgroundColor: '#fff5f5' },
  inputWrapperValid: { borderColor: '#27ae60', borderWidth: 2 },
  input: { padding: 14, fontSize: 15, color: '#2c3e50' },
  errorText: { color: '#e74c3c', fontSize: 12, marginTop: 4, marginLeft: 4, fontWeight: '500' },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  eyeBtn: { paddingHorizontal: 12, paddingVertical: 14 },
  eyeText: { fontSize: 18 },
  textArea: { height: 80, textAlignVertical: 'top' },
  charCount: { fontSize: 11, color: '#95a5a6', textAlign: 'right', marginTop: -8, marginBottom: 12 },
  strengthBox: {
    backgroundColor: '#fff', borderRadius: 8, padding: 12,
    marginBottom: 14, borderWidth: 1, borderColor: '#eee',
  },
  strengthBar: { height: 6, backgroundColor: '#ecf0f1', borderRadius: 3, overflow: 'hidden' },
  strengthFill: { height: '100%', borderRadius: 3 },
  strengthLabel: { fontSize: 13, fontWeight: '600', marginTop: 6 },
  rulesBox: { marginTop: 8 },
  rule: { fontSize: 12, color: '#95a5a6', marginVertical: 1 },
  ruleOk: { color: '#27ae60', fontWeight: '500' },
  registerButton: {
    backgroundColor: '#27ae60', borderRadius: 8, padding: 15,
    alignItems: 'center', marginTop: 10,
  },
  registerButtonDisabled: { backgroundColor: '#95a5a6', opacity: 0.7 },
  registerButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  loginLink: { color: '#3498db', textAlign: 'center', marginTop: 15, fontSize: 15 },
});

export default RegisterScreen;