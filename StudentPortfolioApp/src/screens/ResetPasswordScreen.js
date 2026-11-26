import React, { useState, useEffect } from 'react';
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
  ScrollView,
} from 'react-native';
import api from '../api/apiService';

const ResetPasswordScreen = ({ route, navigation }) => {
  const routeToken = route.params?.token || '';
  const [token, setToken] = useState(routeToken);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [hasTokenFromLink, setHasTokenFromLink] = useState(!!routeToken);

  useEffect(() => {
    if (routeToken) {
      setToken(routeToken);
      Alert.alert(
        '✅ Token Detected',
        'Your reset token has been detected. Enter your new password below.',
        [{ text: 'OK' }]
      );
    }
  }, [routeToken]);

  const handleReset = async () => {
    if (!token || token.trim() === '') {
      Alert.alert('Error', 'Please enter your reset token');
      return;
    }
    if (!newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in both password fields');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const response = await api.resetPassword(token.trim(), newPassword);
      if (response.success) {
        Alert.alert(
          '✅ Success',
          'Password reset successfully! You can now login with your new password.',
          [{ text: 'OK', onPress: () => navigation.replace('Login') }]
        );
      } else {
        Alert.alert('Error', response.error || 'Failed to reset password');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.formContainer}>
          <Text style={styles.title}>Set New Password</Text>
          <Text style={styles.subtitle}>
            Enter your reset token and new password
          </Text>

          {!hasTokenFromLink ? (
            // Show manual token input with instructions
            <View style={styles.manualBox}>
              <Text style={styles.manualLabel}>
                📋 Paste your reset token from the email
              </Text>
              <TextInput
                style={[styles.input, styles.tokenInput]}
                placeholder="Paste token here"
                value={token}
                onChangeText={setToken}
                multiline={true}
                numberOfLines={2}
                autoCapitalize="none"
              />
              <Text style={styles.manualHint}>
                Tip: Copy the token from the email and paste it here
              </Text>
            </View>
          ) : (
            // Show token detected
            <View style={styles.tokenDetected}>
              <Text style={styles.tokenDetectedText}>✅ Token detected from email link</Text>
              <Text style={styles.tokenDetectedSubtext}>
                Token: {token.substring(0, 20)}...
              </Text>
            </View>
          )}

          <TextInput
            style={styles.input}
            placeholder="New Password (min 6 characters)"
            value={newPassword}
            onChangeText={setNewPassword}
            secureTextEntry={!showPassword}
          />

          <TextInput
            style={styles.input}
            placeholder="Confirm Password"
            value={confirmPassword}
            onChangeText={setConfirmPassword}
            secureTextEntry={!showPassword}
          />

          <TouchableOpacity 
            style={styles.showPasswordButton}
            onPress={() => setShowPassword(!showPassword)}
          >
            <Text style={styles.showPasswordText}>
              {showPassword ? '🙈 Hide Password' : '👁️ Show Password'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleReset}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.resetButtonText}>Reset Password</Text>
            )}
          </TouchableOpacity>

          {!hasTokenFromLink && (
            <TouchableOpacity 
              style={styles.helpLink}
              onPress={() => Alert.alert(
                'Need Help?',
                '1. Check your email for the reset link\n' +
                '2. Open the link in your browser\n' +
                '3. Copy the token shown on the page\n' +
                '4. Paste it here and set a new password'
              )}
            >
              <Text style={styles.helpLinkText}>❓ Need help finding your token?</Text>
            </TouchableOpacity>
          )}

          {hasTokenFromLink && (
            <TouchableOpacity 
              style={styles.helpLink}
              onPress={() => {
                setHasTokenFromLink(false);
                setToken('');
                Alert.alert('Manual Entry', 'You can now enter a token manually.');
              }}
            >
              <Text style={styles.helpLinkText}>📝 Enter token manually instead</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => navigation.replace('Login')}>
            <Text style={styles.backLink}>← Back to Login</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 20,
  },
  formContainer: {
    paddingHorizontal: 25,
    paddingVertical: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    marginBottom: 25,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 16,
  },
  tokenInput: {
    minHeight: 60,
    textAlignVertical: 'top',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 14,
  },
  manualBox: {
    backgroundColor: '#fff8e1',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#ffb300',
  },
  manualLabel: {
    color: '#e65100',
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '600',
  },
  manualHint: {
    color: '#795548',
    fontSize: 12,
    marginTop: 5,
    textAlign: 'center',
  },
  tokenDetected: {
    backgroundColor: '#e8f5e9',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#43a047',
  },
  tokenDetectedText: {
    color: '#1b5e20',
    fontSize: 15,
    textAlign: 'center',
    fontWeight: '600',
  },
  tokenDetectedSubtext: {
    color: '#2e7d32',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    fontFamily: 'monospace',
  },
  showPasswordButton: {
    alignSelf: 'center',
    marginBottom: 15,
    padding: 8,
  },
  showPasswordText: {
    color: '#3498db',
    fontSize: 14,
  },
  resetButton: {
    backgroundColor: '#27ae60',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginTop: 5,
  },
  resetButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  helpLink: {
    marginTop: 15,
    alignItems: 'center',
  },
  helpLinkText: {
    color: '#3498db',
    fontSize: 14,
  },
  backLink: {
    color: '#7f8c8d',
    textAlign: 'center',
    marginTop: 18,
    fontSize: 16,
  },
});

export default ResetPasswordScreen;