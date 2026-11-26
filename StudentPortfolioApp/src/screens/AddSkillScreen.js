import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import api from '../api/apiService';

// ─────────────────────────────────────────────
// PROFICIENCY LEVELS
// ─────────────────────────────────────────────
const LEVELS = [
  { value: 1, label: 'Beginner', icon: '🌱', color: '#e74c3c', desc: 'Just starting out' },
  { value: 2, label: 'Elementary', icon: '📖', color: '#e67e22', desc: 'Basic understanding' },
  { value: 3, label: 'Intermediate', icon: '⚡', color: '#f39c12', desc: 'Comfortable with it' },
  { value: 4, label: 'Advanced', icon: '🚀', color: '#27ae60', desc: 'Very skilled' },
  { value: 5, label: 'Expert', icon: '👑', color: '#16a085', desc: 'Master level' },
];

const AddSkillScreen = ({ navigation }) => {
  const [skillName, setSkillName] = useState('');
  const [proficiency, setProficiency] = useState(3);
  const [yearsExperience, setYearsExperience] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!skillName.trim()) {
      Alert.alert('Error', 'Skill name is required');
      return;
    }

    if (skillName.trim().length < 2) {
      Alert.alert('Error', 'Skill name must be at least 2 characters');
      return;
    }

    setLoading(true);
    try {
      const response = await api.addSkill({
        skill_name: skillName.trim(),
        proficiency_level: proficiency,
        years_of_experience: parseFloat(yearsExperience) || 0,
      });

      if (response.success) {
        Alert.alert('Success', 'Skill added successfully!', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('Error', response.message || 'Failed to add skill');
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const selectedLevel = LEVELS.find((l) => l.value === proficiency);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.formContainer}>
        {/* Skill Name */}
        <Text style={styles.label}>Skill Name *</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., JavaScript, Welding, Plumbing, Graphic Design"
          placeholderTextColor="#999"
          value={skillName}
          onChangeText={setSkillName}
          autoCapitalize="words"
          maxLength={100}
        />
        <Text style={styles.hint}>{skillName.length}/100</Text>

        {/* Proficiency Level */}
        <Text style={styles.label}>Proficiency Level *</Text>
        <Text style={styles.subLabel}>How skilled are you?</Text>

        <View style={styles.levelsContainer}>
          {LEVELS.map((level) => (
            <TouchableOpacity
              key={level.value}
              style={[
                styles.levelButton,
                proficiency === level.value && {
                  backgroundColor: level.color,
                  borderColor: level.color,
                },
              ]}
              onPress={() => setProficiency(level.value)}
              activeOpacity={0.7}
            >
              <Text style={styles.levelIcon}>{level.icon}</Text>
              <Text
                style={[
                  styles.levelLabel,
                  proficiency === level.value && styles.levelLabelActive,
                ]}
              >
                {level.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Selected level description */}
        {selectedLevel && (
          <View style={[styles.descBox, { borderLeftColor: selectedLevel.color }]}>
            <Text style={styles.descIcon}>{selectedLevel.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.descTitle}>{selectedLevel.label}</Text>
              <Text style={styles.descText}>{selectedLevel.desc}</Text>
            </View>
          </View>
        )}

        {/* Years of Experience */}
        <Text style={styles.label}>Years of Experience</Text>
        <Text style={styles.subLabel}>Optional — how long have you practiced this?</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., 2.5"
          placeholderTextColor="#999"
          value={yearsExperience}
          onChangeText={(text) => setYearsExperience(text.replace(/[^0-9.]/g, ''))}
          keyboardType="decimal-pad"
          maxLength={4}
        />

        {/* Submit Button */}
        <TouchableOpacity
          style={[styles.submitButton, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>+ Add Skill</Text>
          )}
        </TouchableOpacity>

        {/* Cancel */}
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  formContainer: {
    padding: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 4,
    marginTop: 16,
  },
  subLabel: {
    fontSize: 12,
    color: '#95a5a6',
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 15,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    fontSize: 15,
    color: '#2c3e50',
  },
  hint: {
    fontSize: 11,
    color: '#95a5a6',
    textAlign: 'right',
    marginTop: 4,
  },

  // Levels
  levelsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  levelButton: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#e0e0e0',
  },
  levelIcon: {
    fontSize: 24,
    marginBottom: 4,
  },
  levelLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7f8c8d',
  },
  levelLabelActive: {
    color: '#fff',
  },

  // Description box
  descBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
    borderLeftWidth: 4,
  },
  descIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  descTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  descText: {
    fontSize: 12,
    color: '#7f8c8d',
    marginTop: 2,
  },

  // Buttons
  submitButton: {
    backgroundColor: '#27ae60',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
    elevation: 3,
    shadowColor: '#27ae60',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: 'bold',
  },
  cancelButton: {
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  cancelText: {
    color: '#95a5a6',
    fontSize: 15,
    fontWeight: '600',
  },
});

export default AddSkillScreen;