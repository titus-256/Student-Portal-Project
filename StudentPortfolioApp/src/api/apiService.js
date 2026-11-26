import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';


const API_URL = 'http://10.125.221.29/student-portfolio-api';

class ApiService {
  constructor() {
    this.baseURL = API_URL;
  }

  async request(endpoint, method = 'GET', data = null) {
    try {

      // Clean the endpoint to avoid double slashes in the URL
      const cleanEndpoint = endpoint.replace(/^\/+/, '');
      const url = `${this.baseURL}/${cleanEndpoint}`;
      
      // Only log in development
      if (__DEV__) {
        console.log(`🌐 ${method} ${cleanEndpoint}`);
      }

      const adminToken = await AsyncStorage.getItem('adminToken');
      const studentToken = await AsyncStorage.getItem('token');
      const token = adminToken || studentToken;
       
      //these tell srver that we are sending and accepting json data
      const headers = {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      };

      //allows server to receive token and determine whether 
      //request is authorized or not
      if (token) headers['Authorization'] = token;

      const config = { method, headers };

      if (data && (method === 'POST' || method === 'PUT')) {
        config.body = JSON.stringify(data);
      }

      // ── Request timeout (30s) ──
      //this code sets a timeout for the fetch request. 
      // If the server does not respond within 30 seconds, 
      // the request will be aborted to prevent hanging requests.
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      config.signal = controller.signal;

      let response;
      try {
        //app contacts server and waits for response
        response = await fetch(url, config);
      } finally {
        clearTimeout(timeoutId);
      }

      //rsponse is read as text and then parsed to JSON. 
      // This is done to handle cases where the server returns invalid JSON.
      const raw = await response.text();
      let responseData;

      try {
        responseData = JSON.parse(raw.replace(/^\uFEFF/, '').trim());
      } catch (parseError) {
        if (__DEV__) {
          console.error('❌ Invalid JSON:', raw.slice(0, 200));
        }
        throw new Error('Server returned invalid response');
      }

      // ── Auto-logout on 401 ──
      if (response.status === 401) {
        await AsyncStorage.multiRemove(['token', 'user', 'adminToken', 'admin']);
        throw new Error(responseData.error || 'Session expiared');
      }

      if (!response.ok) {
        // Preserve field-level errors
        const err = new Error(responseData.error || 'Request failed');
        err.fields = responseData.fields || null;
        err.status = response.status;
        throw err;
      }

      return responseData;
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Request timed out. Check your connection.');
      }
      throw error;
    }
  }

  async uploadProfileImage(studentId, imageUri) {
    return this.uploadStudentImage('profile_image', 'api/upload_profile.php', imageUri);
  }

  async uploadCoverImage(studentId, imageUri) {
    return this.uploadStudentImage('cover_image', 'api/upload_cover.php', imageUri);
  }

  async uploadStudentImage(fieldName, endpoint, imageUri) {
    try {
      const token = await AsyncStorage.getItem('token');
      const cleanUri = imageUri.split('?')[0];
      const filename = cleanUri.split('/').pop() || 'profile.jpg';
      const extension = filename.split('.').pop()?.toLowerCase();
      const mimeType = extension === 'png'
        ? 'image/png'
        : extension === 'webp'
          ? 'image/webp'
          : 'image/jpeg';

      // Use Expo's native multipart uploader instead of FormData. This avoids
      // React Native's unsupported FormData file-part error on Android.
      const response = await FileSystem.uploadAsync(
        `${this.baseURL}/${endpoint}`,
        imageUri,
        {
          httpMethod: 'POST',
          uploadType: FileSystem.FileSystemUploadType.MULTIPART,
          fieldName,
          mimeType,
          headers: token ? { Authorization: token } : {},
        }
      );

      let data;
      try {
        data = JSON.parse(response.body);
      } catch {
        throw new Error('Server returned an invalid upload response');
      }

      if (response.status < 200 || response.status >= 300) {
        throw new Error(data.error || 'Upload failed');
      }

      return data;
    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  }

  async removeCoverImage() {
    return this.request('api/upload_cover.php', 'DELETE');
  }

    // ============ ADMIN - CERTIFICATIONS / ACHIEVEMENTS ============
  async adminGetVerifications(type = 'certification', verified = '') {
    const qs = `&type=${type}${verified !== '' ? `&verified=${verified}` : ''}`;
    return this.request(`index.php?path=admin-verify${qs}`, 'GET');
  }
  async adminVerifyItem(type, id, isVerified) {
    return this.request(`index.php?path=admin-verify&type=${type}&id=${id}`, 'PUT', { is_verified: isVerified });
  }
  async adminDeleteVerification(type, id) {
    return this.request(`index.php?path=admin-verify&type=${type}&id=${id}`, 'DELETE');
  }

  // ============ ADMIN - SYSTEM SETTINGS ============
  async adminGetSettings() { return this.request('index.php?path=admin-settings', 'GET'); }
  async adminCreateSetting(data) { return this.request('index.php?path=admin-settings', 'POST', data); }
  async adminUpdateSetting(id, data) { return this.request(`index.php?path=admin-settings&id=${id}`, 'PUT', data); }
  async adminDeleteSetting(id) { return this.request(`index.php?path=admin-settings&id=${id}`, 'DELETE'); }

  // ============ ADMIN - STUDENTS ============
  async adminGetStudents(search = '', status = '') {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (status) params.append('status', status);
    const qs = params.toString() ? `&${params.toString()}` : '';
    return this.request(`index.php?path=admin-students${qs}`, 'GET');
  }

  async adminGetStudent(id) {
    return this.request(`index.php?path=admin-students&id=${id}`, 'GET');
  }

  async adminUpdateStudent(id, data) {
    return this.request(`index.php?path=admin-students&id=${id}`, 'PUT', data);
  }

  async adminDeleteStudent(id) {
    return this.request(`index.php?path=admin-students&id=${id}`, 'DELETE');
  }

  // ============ ADMIN - TRADE CATEGORIES ============
  async adminGetTrades() {
    return this.request('index.php?path=admin-trade-categories', 'GET');
  }

  async adminGetTrade(id) {
    return this.request(`index.php?path=admin-trade-categories&id=${id}`, 'GET');
  }

  async adminCreateTrade(data) {
    return this.request('index.php?path=admin-trade-categories', 'POST', data);
  }

  async adminUpdateTrade(id, data) {
    return this.request(`index.php?path=admin-trade-categories&id=${id}`, 'PUT', data);
  }

  async adminDeleteTrade(id) {
    return this.request(`index.php?path=admin-trade-categories&id=${id}`, 'DELETE');
  }

  // ============ AUTH ============
  async register(userData) {
    return this.request('api/auth.php?action=register', 'POST', userData);
  }
  async login(email, password) {
    return this.request('api/auth.php?action=login', 'POST', { email, password });
  }
  async logout() {
    return this.request('api/auth.php?action=logout', 'POST');
  }
  async forgotPassword(email) {
    return this.request('api/auth.php?action=forgot', 'POST', { email });
  }
  async resetPassword(token, newPassword) {
    return this.request('api/auth.php?action=reset', 'POST', { token, new_password: newPassword });
  }

  // ============ STUDENTS ============
  async getProfile(id) {
    return this.request(`api/students.php?id=${id}`, 'GET');
  }
  async getPortfolioItemCounts() {
    const results = await Promise.allSettled([
      this.getCertifications(),
      this.getAchievements(),
      this.getLanguages(),
      this.getSocialMedia(),
    ]);
    const count = (result) =>
      result.status === 'fulfilled' && Array.isArray(result.value)
        ? result.value.length
        : 0;

    return {
      certifications: count(results[0]),
      achievements: count(results[1]),
      languages: count(results[2]),
      social_media: count(results[3]),
    };
  }
  async updateProfile(id, data) {
    return this.request(`api/students.php?id=${id}`, 'PUT', data);
  }

  // ============ EDUCATION ============
  async getEducation() {
    return this.request('api/education.php', 'GET');
  }
  async getEducationById(id) {
    return this.request(`api/education.php?id=${id}`, 'GET');
  }
  async addEducation(data) {
    return this.request('api/education.php', 'POST', data);
  }
  async updateEducation(id, data) {
    return this.request(`api/education.php?id=${id}`, 'PUT', data);
  }
  async deleteEducation(id) {
    return this.request(`api/education.php?id=${id}`, 'DELETE');
  }

  // ============ EXPERIENCE ============
  async getExperience() {
    return this.request('api/experience.php', 'GET');
  }
  async getExperienceById(id) {
    return this.request(`api/experience.php?id=${id}`, 'GET');
  }
  async addExperience(data) {
    return this.request('api/experience.php', 'POST', data);
  }
  async updateExperience(id, data) {
    return this.request(`api/experience.php?id=${id}`, 'PUT', data);
  }
  async deleteExperience(id) {
    return this.request(`api/experience.php?id=${id}`, 'DELETE');
  }

  // ============ SKILLS ============
  async getSkills() {
    return this.request('api/skills.php', 'GET');
  }
  async addSkill(data) {
    return this.request('api/skills.php', 'POST', data);
  }
  async deleteSkill(id) {
    return this.request(`api/skills.php?id=${id}`, 'DELETE');
  }

  // ============ PROJECTS ============
  async getProjects() {
    return this.request('api/projects.php', 'GET');
  }
  async getProjectById(id) {
    return this.request(`api/projects.php?id=${id}`, 'GET');
  }
  async addProject(data) {
    return this.request('api/projects.php', 'POST', data);
  }
  async updateProject(id, data) {
    return this.request(`api/projects.php?id=${id}`, 'PUT', data);
  }
  async deleteProject(id) {
    return this.request(`api/projects.php?id=${id}`, 'DELETE');
  }

  // ============ CERTIFICATIONS ============
  async getCertifications() {
    return this.request('api/certifications.php', 'GET');
  }
  async getCertificationById(id) {
    return this.request(`api/certifications.php?id=${id}`, 'GET');
  }
  async addCertification(data) {
    return this.request('api/certifications.php', 'POST', data);
  }
  async updateCertification(id, data) {
    return this.request(`api/certifications.php?id=${id}`, 'PUT', data);
  }
  async deleteCertification(id) {
    return this.request(`api/certifications.php?id=${id}`, 'DELETE');
  }

  // ============ ACHIEVEMENTS ============
  async getAchievements() {
    return this.request('api/achievements.php', 'GET');
  }
  async getAchievementById(id) {
    return this.request(`api/achievements.php?id=${id}`, 'GET');
  }
  async addAchievement(data) {
    return this.request('api/achievements.php', 'POST', data);
  }
  async updateAchievement(id, data) {
    return this.request(`api/achievements.php?id=${id}`, 'PUT', data);
  }
  async deleteAchievement(id) {
    return this.request(`api/achievements.php?id=${id}`, 'DELETE');
  }

  // ============ LANGUAGES ============
  async getLanguages() {
    return this.request('api/languages.php', 'GET');
  }
  async addLanguage(data) {
    return this.request('api/languages.php', 'POST', data);
  }
  async updateLanguage(id, data) {
    return this.request(`api/languages.php?id=${id}`, 'PUT', data);
  }
  async deleteLanguage(id) {
    return this.request(`api/languages.php?id=${id}`, 'DELETE');
  }

    // ============ JOBS ============
  async getJobListings(search = '') {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`api/job_listings.php${qs}`, 'GET');
  }
  async getJobById(id) {
    return this.request(`api/job_listings.php?id=${id}`, 'GET');
  }
  async getMyApplications() {
    return this.request('api/job_applications.php', 'GET');
  }
  async getApplicationById(id) {
    return this.request(`api/job_applications.php?id=${id}`, 'GET');
  }
  async applyForJob(data) {
    return this.request('api/job_applications.php', 'POST', data);
  }
  async cancelApplication(id) {
    return this.request(`api/job_applications.php?id=${id}`, 'PUT', { status: 'Cancelled' });
  }
  async withdrawApplication(id) {
    return this.request(`api/job_applications.php?id=${id}`, 'DELETE');
  }
  async getIndustryPartners() {
    return this.request('api/industry_partners.php', 'GET');
  }

    // ============ ANALYTICS ============
  async getPortfolioStats() {
    return this.request('api/portfolio_analytics.php', 'GET');
  }
  async trackPortfolioView() {
    return this.request('api/portfolio_analytics.php?action=view', 'POST', {});
  }
  async trackPortfolioShare() {
    return this.request('api/portfolio_analytics.php?action=share', 'POST', {});
  }
  async trackPortfolioDownload() {
    return this.request('api/portfolio_analytics.php?action=download', 'POST', {});
  }
  async trackPortfolioLike() {
    return this.request('api/portfolio_analytics.php?action=like', 'POST', {});
  }

  // ============ EQUIPMENT ============
  async getEquipment() {
    return this.request('api/equipment.php', 'GET');
  }
  async getEquipmentById(id) {
    return this.request(`api/equipment.php?id=${id}`, 'GET');
  }
  
  // ============ EQUIPMENT RESERVATIONS ============
  async getMyReservations() {
    return this.request('api/equipment_reservations.php', 'GET');
  }
  async getReservationById(id) {
    return this.request(`api/equipment_reservations.php?id=${id}`, 'GET');
  }
  async bookEquipment(data) {
    return this.request('api/equipment_reservations.php', 'POST', data);
  }
  async cancelReservation(id) {
    return this.request(`api/equipment_reservations.php?id=${id}`, 'PUT', { status: 'Cancelled' });
  }
  async deleteReservation(id) {
    return this.request(`api/equipment_reservations.php?id=${id}`, 'DELETE');
  }

    // ============ MESSAGES ============
  async getConversations() {
    return this.request('api/messages.php?action=conversations', 'GET');
  }
  async getMessageThread(otherUserId) {
    return this.request(`api/messages.php?action=thread&with=${otherUserId}`, 'GET');
  }
  async getUnreadCount() {
    return this.request('api/messages.php?action=unread_count', 'GET');
  }
  async sendMessage(data) {
    return this.request('api/messages.php', 'POST', data);
  }
  async deleteMessage(id) {
    return this.request(`api/messages.php?id=${id}`, 'DELETE');
  }
  
  // ============ STUDENT DIRECTORY ============
  async getStudentDirectory(search = '') {
    const qs = search ? `?action=directory&search=${encodeURIComponent(search)}` : '?action=directory';
    return this.request(`api/students.php${qs}`, 'GET');
  }

    // ============ ADMIN AUTH ============

  async getAdminDashboard() {
    return this.request('index.php?path=admin-dashboard', 'GET');
  }

    // ============ ADMIN - COURSES ============
  async adminGetCourses() { return this.request('index.php?path=admin-courses', 'GET'); }
  async adminCreateCourse(data) { return this.request('index.php?path=admin-courses', 'POST', data); }
  async adminUpdateCourse(id, data) { return this.request(`index.php?path=admin-courses&id=${id}`, 'PUT', data); }
  async adminDeleteCourse(id) { return this.request(`index.php?path=admin-courses&id=${id}`, 'DELETE'); }

  // ============ ADMIN - EQUIPMENT ============
  async adminGetEquipment() { return this.request('index.php?path=admin-equipment', 'GET'); }
  async adminCreateEquipment(data) { return this.request('index.php?path=admin-equipment', 'POST', data); }
  async adminUpdateEquipment(id, data) { return this.request(`index.php?path=admin-equipment&id=${id}`, 'PUT', data); }
  async adminDeleteEquipment(id) { return this.request(`index.php?path=admin-equipment&id=${id}`, 'DELETE'); }

  // ============ ADMIN - RESERVATIONS ============
  async adminGetReservations(status = '') {
    const qs = status ? `&status=${status}` : '';
    return this.request(`index.php?path=admin-reservations${qs}`, 'GET');
  }
  async adminUpdateReservation(id, data) { return this.request(`index.php?path=admin-reservations&id=${id}`, 'PUT', data); }
  async adminDeleteReservation(id) { return this.request(`index.php?path=admin-reservations&id=${id}`, 'DELETE'); }

  // ============ ADMIN - PARTNERS ============
  async adminGetPartners() { return this.request('index.php?path=admin-partners', 'GET'); }
  async adminCreatePartner(data) { return this.request('index.php?path=admin-partners', 'POST', data); }
  async adminUpdatePartner(id, data) { return this.request(`index.php?path=admin-partners&id=${id}`, 'PUT', data); }
  async adminDeletePartner(id) { return this.request(`index.php?path=admin-partners&id=${id}`, 'DELETE'); }

  // ============ ADMIN - JOBS ============
  async adminGetJobs() { return this.request('index.php?path=admin-jobs', 'GET'); }
  async adminCreateJob(data) { return this.request('index.php?path=admin-jobs', 'POST', data); }
  async adminUpdateJob(id, data) { return this.request(`index.php?path=admin-jobs&id=${id}`, 'PUT', data); }
  async adminDeleteJob(id) { return this.request(`index.php?path=admin-jobs&id=${id}`, 'DELETE'); }

  // ============ ADMIN - APPLICATIONS ============
  async adminGetApplications(status = '') {
    const qs = status ? `&status=${status}` : '';
    return this.request(`index.php?path=admin-applications${qs}`, 'GET');
  }
  async adminUpdateApplication(id, data) { return this.request(`index.php?path=admin-applications&id=${id}`, 'PUT', data); }
  async adminDeleteApplication(id) { return this.request(`index.php?path=admin-applications&id=${id}`, 'DELETE'); }

  // ============ SOCIAL MEDIA ============
  async getSocialMedia() {
    return this.request('api/social_media.php', 'GET');
  }
  async addSocialMedia(data) {
    return this.request('api/social_media.php', 'POST', data);
  }
  async updateSocialMedia(id, data) {
    return this.request(`api/social_media.php?id=${id}`, 'PUT', data);
  }
  async deleteSocialMedia(id) {
    return this.request(`api/social_media.php?id=${id}`, 'DELETE');
  }
}

//makes the ApiService class available for import in other files.
export default new ApiService();