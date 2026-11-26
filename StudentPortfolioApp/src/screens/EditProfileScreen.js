import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  ImageBackground,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../api/apiService';

const EditProfileScreen = ({ route, navigation }) => {
  const existingUser = route.params?.user;
  const [formData, setFormData] = useState({
    name: existingUser?.name || '',
    department: existingUser?.department || '',
    year: existingUser?.year || '',
    bio: existingUser?.bio || '',
    phone: existingUser?.phone || '',
    gender: existingUser?.gender || '',
    date_of_birth: existingUser?.date_of_birth || '',
    address: existingUser?.address || '',
    profile_image: existingUser?.profile_image || '',
    cover_image: existingUser?.cover_image || '',
  });
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [coverUploading, setCoverUploading] = useState(false);

  const update = (key, value) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  // ─────────────────────────────────────────────
  // IMAGE PICKER
  // ─────────────────────────────────────────────
  const pickImage = async (imageType = 'profile') => {
    try {
      // Request permissions
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          `Please grant access to your photo library to upload a ${imageType === 'cover' ? 'cover photo' : 'profile picture'}`
        );
        return;
      }

      // Open picker
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: imageType === 'cover' ? [16, 6] : [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0].uri, imageType);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image: ' + error.message);
    }
  };

  const takePhoto = async (imageType = 'profile') => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      
      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          `Please grant camera access to take a ${imageType === 'cover' ? 'cover photo' : 'profile picture'}`
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: imageType === 'cover' ? [16, 6] : [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && result.assets[0]) {
        await uploadImage(result.assets[0].uri, imageType);
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo: ' + error.message);
    }
  };

  const uploadImage = async (uri, imageType = 'profile') => {
    const isCover = imageType === 'cover';
    const imageField = isCover ? 'cover_image' : 'profile_image';
    if (isCover) setCoverUploading(true);
    else setUploading(true);
    try {
      const response = isCover
        ? await api.uploadCoverImage(existingUser.id, uri)
        : await api.uploadProfileImage(existingUser.id, uri);
      
      if (response.success) {
        update(imageField, response.data[imageField]);
        
        // Update AsyncStorage
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          parsed[imageField] = response.data[imageField];
          await AsyncStorage.setItem('user', JSON.stringify(parsed));
        }
        
        Alert.alert('Success', `${isCover ? 'Cover photo' : 'Profile photo'} updated!`);
      }
    } catch (error) {
      Alert.alert('Upload Failed', error.message || 'Could not upload image');
    } finally {
      if (isCover) setCoverUploading(false);
      else setUploading(false);
    }
  };

  const showImageOptions = (imageType = 'profile') => {
    Alert.alert(
      `Change ${imageType === 'cover' ? 'Cover Photo' : 'Profile Photo'}`,
      'Choose an option',
      [
        { text: 'Take Photo', onPress: () => takePhoto(imageType) },
        { text: 'Choose from Gallery', onPress: () => pickImage(imageType) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const removeCoverImage = () => {
    Alert.alert('Remove cover photo?', 'Your profile will show the default banner.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setCoverUploading(true);
          try {
            const response = await api.removeCoverImage();
            if (!response.success) throw new Error(response.error || 'Could not remove cover photo');
            update('cover_image', '');
            const storedUser = await AsyncStorage.getItem('user');
            if (storedUser) {
              const parsed = JSON.parse(storedUser);
              delete parsed.cover_image;
              await AsyncStorage.setItem('user', JSON.stringify(parsed));
            }
          } catch (error) {
            Alert.alert('Remove Failed', error.message || 'Could not remove cover photo');
          } finally {
            setCoverUploading(false);
          }
        },
      },
    ]);
  };

  useEffect(() => {
    if (route.params?.focusCover) showImageOptions('cover');
  }, [route.params?.focusCover]);

  // ─────────────────────────────────────────────
  // SUBMIT
  // ─────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }

    setLoading(true);
    try {
      const response = await api.updateProfile(existingUser.id, formData);
      
      if (response.success) {
        // Update AsyncStorage
        const storedUser = await AsyncStorage.getItem('user');
        if (storedUser) {
          const parsed = JSON.parse(storedUser);
          const updated = { ...parsed, ...formData };
          await AsyncStorage.setItem('user', JSON.stringify(updated));
        }
        
        Alert.alert('Success', 'Profile updated successfully', [
          { text: 'OK', onPress: () => navigation.goBack() },
        ]);
      } else {
        Alert.alert('Error', response.error || 'Update failed');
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
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.coverSection}>
          <ImageBackground
            source={formData.cover_image ? { uri: formData.cover_image } : undefined}
            style={styles.coverPreview}
            imageStyle={styles.coverPreviewImage}
          >
            {!formData.cover_image && <View style={styles.coverFallback} />}
            <View style={styles.coverShade} />
            <TouchableOpacity
              style={styles.coverChangeButton}
              onPress={() => showImageOptions('cover')}
              disabled={coverUploading}
            >
              {coverUploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.coverChangeText}>📷  Change cover photo</Text>}
            </TouchableOpacity>
          </ImageBackground>
          <Text style={styles.coverHint}>Use a wide photo to create a polished profile header.</Text>
          {!!formData.cover_image && (
            <TouchableOpacity onPress={removeCoverImage} disabled={coverUploading} style={styles.removeCoverButton}>
              <Text style={styles.removeCoverText}>Remove cover photo</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* ═══ AVATAR ═══ */}
        <View style={styles.avatarSection}>
          <TouchableOpacity
            style={styles.avatarWrapper}
            onPress={() => showImageOptions('profile')}
            disabled={uploading}
          >
            {formData.profile_image ? (
              <Image
                source={{ uri: formData.profile_image }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>
                  {formData.name?.charAt(0) || '?'}
                </Text>
              </View>
            )}
            
            {uploading ? (
              <View style={styles.avatarOverlay}>
                <ActivityIndicator color="#fff" size="large" />
              </View>
            ) : (
              <View style={styles.cameraBadge}>
                <Text style={styles.cameraIcon}>📷</Text>
              </View>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity onPress={() => showImageOptions('profile')} disabled={uploading}>
            <Text style={styles.changePhotoText}>
              {uploading ? 'Uploading...' : 'Change Profile Photo'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* ═══ FIELDS ═══ */}
        <View style={styles.field}>
          <Text style={styles.label}>Full Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="Your full name"
            value={formData.name}
            onChangeText={(t) => update('name', t)}
            maxLength={100}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Department</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Computer Science"
            value={formData.department}
            onChangeText={(t) => update('department', t)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Year</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Year 3"
            value={formData.year}
            onChangeText={(t) => update('year', t)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            placeholder="+256 7XX XXX XXX"
            value={formData.phone}
            onChangeText={(t) => update('phone', t)}
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Address</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Gulu, Uganda"
            value={formData.address}
            onChangeText={(t) => update('address', t)}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Date of Birth</Text>
          <TextInput
            style={styles.input}
            placeholder="YYYY-MM-DD"
            value={formData.date_of_birth}
            onChangeText={(t) => update('date_of_birth', t)}
            keyboardType="numbers-and-punctuation"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Bio</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Tell employers about yourself..."
            value={formData.bio}
            onChangeText={(t) => update('bio', t)}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            maxLength={1000}
          />
          <Text style={styles.hint}>{formData.bio.length}/1000</Text>
        </View>

        <TouchableOpacity
          style={[styles.submitButton, loading && { opacity: 0.7 }]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>Save Changes</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  scroll: { padding: 20, paddingBottom: 40 },

  coverSection: { marginBottom: 22 },
  coverPreview: {
    height: 150,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: '#234b70',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    padding: 12,
  },
  coverPreviewImage: { borderRadius: 14 },
  coverFallback: { ...StyleSheet.absoluteFillObject, backgroundColor: '#27658e' },
  coverShade: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(4, 20, 35, 0.2)' },
  coverChangeButton: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: 20,
    backgroundColor: 'rgba(10, 24, 38, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  coverChangeText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  coverHint: { color: '#778391', fontSize: 12, marginTop: 8 },
  removeCoverButton: { alignSelf: 'flex-end', paddingTop: 8, paddingHorizontal: 4 },
  removeCoverText: { color: '#c0392b', fontSize: 12, fontWeight: '600' },

  // Avatar
  avatarSection: { alignItems: 'center', marginBottom: 30 },
  avatarWrapper: { position: 'relative', marginBottom: 12 },
  avatar: {
    width: 120, height: 120, borderRadius: 60,
    borderWidth: 4, borderColor: '#3498db',
  },
  avatarPlaceholder: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: '#3498db',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 4, borderColor: '#fff',
  },
  avatarText: { color: '#fff', fontSize: 48, fontWeight: 'bold' },
  avatarOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 60, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center',
  },
  cameraBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#3498db',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#fff',
  },
  cameraIcon: { fontSize: 16 },
  changePhotoText: {
    color: '#3498db', fontSize: 14, fontWeight: '600',
  },

  // Fields
  field: { marginBottom: 16 },
  label: { fontSize: 14, fontWeight: '600', color: '#2c3e50', marginBottom: 6 },
  input: {
    backgroundColor: '#fff', borderRadius: 10, padding: 14,
    borderWidth: 1, borderColor: '#e0e0e0', fontSize: 15,
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  hint: { fontSize: 11, color: '#95a5a6', textAlign: 'right', marginTop: 4 },

  // Buttons
  submitButton: {
    backgroundColor: '#27ae60', borderRadius: 10, padding: 16,
    alignItems: 'center', marginTop: 10, elevation: 3,
  },
  submitButtonText: { color: '#fff', fontSize: 17, fontWeight: 'bold' },
  cancelButton: { padding: 16, alignItems: 'center', marginTop: 8 },
  cancelText: { color: '#95a5a6', fontSize: 15, fontWeight: '600' },
});

export default EditProfileScreen;