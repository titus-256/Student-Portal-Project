<?php
require_once 'config/database.php';

// Set JSON content type for all responses
header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
$path = isset($_GET['path']) ? $_GET['path'] : '';
$pathParts = explode('/', $path);
$resource = $pathParts[0] ?? '';
$id = $pathParts[1] ?? null;

// Authentication helper function
function authenticate($pdo) {
    $headers = getallheaders();
    $token = $headers['Authorization'] ?? '';
    
    if (!$token) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit();
    }
    
    $stmt = $pdo->prepare("SELECT id FROM students WHERE token = ? AND token_expiry > NOW()");
    $stmt->execute([$token]);
    $user = $stmt->fetch();
    
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Invalid or expired token']);
        exit();
    }
    
    return $user['id'];
}

// Helper function to check if user is admin
function isAdmin($pdo, $user_id) {
    $stmt = $pdo->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->execute([$user_id]);
    $user = $stmt->fetch();
    return $user && $user['role'] === 'admin';
}

// Helper function to log activity
function logActivity($pdo, $student_id, $action, $description = null) {
    $ip = $_SERVER['REMOTE_ADDR'] ?? null;
    $user_agent = $_SERVER['HTTP_USER_AGENT'] ?? null;
    $stmt = $pdo->prepare("
        INSERT INTO activity_logs (student_id, action, description, ip_address, user_agent) 
        VALUES (?, ?, ?, ?, ?)
    ");
    $stmt->execute([$student_id, $action, $description, $ip, $user_agent]);
}

// Routing
switch($resource) {
    // ============================================
    // AUTHENTICATION
    // ============================================
    case 'auth':
        require_once 'api/auth.php';
        break;
    
    // ============================================
    // CORE STUDENT DATA
    // ============================================
    case 'students':
        require_once 'api/students.php';
        break;
    
    case 'education':
        require_once 'api/education.php';
        break;
    
    case 'experience':
        require_once 'api/experience.php';
        break;
    
    case 'skills':
        require_once 'api/skills.php';
        break;
    
    case 'projects':
        require_once 'api/projects.php';
        break;
    
    // ============================================
    // VOCATIONAL STRUCTURE (Admin Only)
    // ============================================
    case 'trade-categories':
    case 'trade_categories':
        require_once 'api/trade_categories.php';
        break;
    
    case 'courses':
        require_once 'api/courses.php';
        break;
    
    // ============================================
    // STUDENT PORTFOLIO DATA
    // ============================================
    case 'certifications':
        require_once 'api/certifications.php';
        break;
    
    case 'achievements':
        require_once 'api/achievements.php';
        break;
    
    case 'languages':
        require_once 'api/languages.php';
        break;
    
    case 'social-media':
    case 'social_media':
        require_once 'api/social_media.php';
        break;
    
    // ============================================
    // EQUIPMENT MANAGEMENT
    // ============================================
    case 'equipment':
        require_once 'api/equipment.php';
        break;
    
    case 'equipment-reservations':
    case 'equipment_reservations':
        require_once 'api/equipment_reservations.php';
        break;
    
    // ============================================
    // INDUSTRY & JOB PLACEMENT
    // ============================================
    case 'industry-partners':
    case 'industry_partners':
        require_once 'api/industry_partners.php';
        break;
    
    case 'job-listings':
    case 'job_listings':
        require_once 'api/job_listings.php';
        break;
    
    case 'job-applications':
    case 'job_applications':
        require_once 'api/job_applications.php';
        break;
    
    // ============================================
    // ANALYTICS & COMMUNICATION
    // ============================================
    case 'portfolio-analytics':
    case 'portfolio_analytics':
        require_once 'api/portfolio_analytics.php';
        break;
    
    case 'messages':
        require_once 'api/messages.php';
        break;
    
    case 'ratings':
        require_once 'api/ratings.php';
        break;
    
    // ============================================
    // ADMIN ONLY
    // ============================================
    case 'dashboard':
        require_once 'api/dashboard.php';
        break;
    
    case 'system-settings':
    case 'system_settings':
        require_once 'api/system_settings.php';
        break;
    
    case 'activity-logs':
    case 'activity_logs':
        require_once 'api/activity_logs.php';
        break;

    // ============================================
    // ADMIN ROUTES
    // ============================================
    case 'admin-auth':
        require_once 'api/admin_auth.php';
        break;
    case 'admin-dashboard':
        require_once 'api/admin_dashboard.php';
        break;
    case 'admin-students':
        require_once 'api/admin_students.php';
        break;
    case 'admin-trade-categories':
        require_once 'api/admin_trade_categories.php';
        break;
    
    case 'admin-courses':
        require_once 'api/admin_courses.php';
        break;
    case 'admin-equipment':
        require_once 'api/admin_equipment.php';
        break;
    case 'admin-reservations':
        require_once 'api/admin_reservations.php';
        break;
    case 'admin-partners':
        require_once 'api/admin_partners.php';
        break;
    case 'admin-jobs':
        require_once 'api/admin_jobs.php';
        break;
    case 'admin-applications':
        require_once 'api/admin_applications.php';
        break;

    case 'admin-verify':
        require_once 'api/admin_verify.php';
        break;
    case 'admin-settings':
        require_once 'api/admin_settings.php';
        break;
    
    // ============================================
    // DEFAULT / API INFO
    // ============================================
    default:
        echo json_encode([
            'success' => true,
            'message' => 'Student Portfolio API',
            'version' => '2.0',
            'timestamp' => date('Y-m-d H:i:s'),
            'endpoints' => [
                // Authentication
                'auth' => [
                    'login' => 'POST /api/auth/login',
                    'register' => 'POST /api/auth/register',
                    'logout' => 'POST /api/auth/logout',
                    'forgot' => 'POST /api/auth/forgot',
                    'reset' => 'POST /api/auth/reset'
                ],
                // Core Student Data
                'students' => [
                    'GET /api/students' => 'Get all students (public)',
                    'GET /api/students/{id}' => 'Get student by ID',
                    'PUT /api/students/{id}' => 'Update student profile',
                    'DELETE /api/students/{id}' => 'Delete student account'
                ],
                'education' => [
                    'GET /api/education' => 'Get all education records',
                    'GET /api/education/{id}' => 'Get education by ID',
                    'POST /api/education' => 'Add education record',
                    'PUT /api/education/{id}' => 'Update education record',
                    'DELETE /api/education/{id}' => 'Delete education record'
                ],
                'experience' => [
                    'GET /api/experience' => 'Get all experience records',
                    'GET /api/experience/{id}' => 'Get experience by ID',
                    'POST /api/experience' => 'Add experience record',
                    'PUT /api/experience/{id}' => 'Update experience record',
                    'DELETE /api/experience/{id}' => 'Delete experience record'
                ],
                'skills' => [
                    'GET /api/skills' => 'Get all skills',
                    'POST /api/skills' => 'Add skill',
                    'DELETE /api/skills/{id}' => 'Delete skill'
                ],
                'projects' => [
                    'GET /api/projects' => 'Get all projects',
                    'GET /api/projects/{id}' => 'Get project by ID',
                    'POST /api/projects' => 'Add project',
                    'PUT /api/projects/{id}' => 'Update project',
                    'DELETE /api/projects/{id}' => 'Delete project'
                ],
                // Vocational Structure (Admin)
                'trade_categories' => [
                    'GET /api/trade-categories' => 'Get all trade categories',
                    'POST /api/trade-categories' => 'Add trade category (Admin)',
                    'PUT /api/trade-categories/{id}' => 'Update trade category (Admin)',
                    'DELETE /api/trade-categories/{id}' => 'Delete trade category (Admin)'
                ],
                'courses' => [
                    'GET /api/courses' => 'Get all courses',
                    'POST /api/courses' => 'Add course (Admin)',
                    'PUT /api/courses/{id}' => 'Update course (Admin)',
                    'DELETE /api/courses/{id}' => 'Delete course (Admin)'
                ],
                // Portfolio Data
                'certifications' => [
                    'GET /api/certifications' => 'Get certifications',
                    'POST /api/certifications' => 'Add certification',
                    'PUT /api/certifications/{id}' => 'Update certification',
                    'DELETE /api/certifications/{id}' => 'Delete certification'
                ],
                'achievements' => [
                    'GET /api/achievements' => 'Get achievements',
                    'POST /api/achievements' => 'Add achievement',
                    'PUT /api/achievements/{id}' => 'Update achievement',
                    'DELETE /api/achievements/{id}' => 'Delete achievement'
                ],
                'languages' => [
                    'GET /api/languages' => 'Get languages',
                    'POST /api/languages' => 'Add language',
                    'PUT /api/languages/{id}' => 'Update language',
                    'DELETE /api/languages/{id}' => 'Delete language'
                ],
                'social_media' => [
                    'GET /api/social-media' => 'Get social media links',
                    'POST /api/social-media' => 'Add social media link',
                    'PUT /api/social-media/{id}' => 'Update social media link',
                    'DELETE /api/social-media/{id}' => 'Delete social media link'
                ],
                // Equipment
                'equipment' => [
                    'GET /api/equipment' => 'Get equipment (Admin)',
                    'POST /api/equipment' => 'Add equipment (Admin)',
                    'PUT /api/equipment/{id}' => 'Update equipment (Admin)',
                    'DELETE /api/equipment/{id}' => 'Delete equipment (Admin)'
                ],
                'equipment_reservations' => [
                    'GET /api/equipment-reservations' => 'Get reservations',
                    'POST /api/equipment-reservations' => 'Create reservation',
                    'PUT /api/equipment-reservations/{id}' => 'Update reservation',
                    'DELETE /api/equipment-reservations/{id}' => 'Delete reservation'
                ],
                // Industry & Jobs
                'industry_partners' => [
                    'GET /api/industry-partners' => 'Get industry partners (Admin)',
                    'POST /api/industry-partners' => 'Add industry partner (Admin)',
                    'PUT /api/industry-partners/{id}' => 'Update industry partner (Admin)',
                    'DELETE /api/industry-partners/{id}' => 'Delete industry partner (Admin)'
                ],
                'job_listings' => [
                    'GET /api/job-listings' => 'Get job listings',
                    'POST /api/job-listings' => 'Add job listing (Admin)',
                    'PUT /api/job-listings/{id}' => 'Update job listing (Admin)',
                    'DELETE /api/job-listings/{id}' => 'Delete job listing (Admin)'
                ],
                'job_applications' => [
                    'GET /api/job-applications' => 'Get job applications',
                    'POST /api/job-applications' => 'Submit job application',
                    'PUT /api/job-applications/{id}' => 'Update application',
                    'DELETE /api/job-applications/{id}' => 'Delete application'
                ],
                // Analytics & Communication
                'portfolio_analytics' => [
                    'GET /api/portfolio-analytics' => 'Get portfolio analytics',
                    'POST /api/portfolio-analytics?action=view' => 'Track view',
                    'POST /api/portfolio-analytics?action=download' => 'Track download',
                    'POST /api/portfolio-analytics?action=share' => 'Track share',
                    'POST /api/portfolio-analytics?action=like' => 'Track like'
                ],
                'messages' => [
                    'GET /api/messages' => 'Get messages',
                    'GET /api/messages?type=sent' => 'Get sent messages',
                    'GET /api/messages?type=unread' => 'Get unread messages',
                    'POST /api/messages' => 'Send message',
                    'PUT /api/messages/{id}' => 'Mark message as read',
                    'DELETE /api/messages/{id}' => 'Delete message'
                ],
                'ratings' => [
                    'GET /api/ratings?student_id={id}' => 'Get ratings for student',
                    'POST /api/ratings' => 'Submit rating',
                    'DELETE /api/ratings/{id}' => 'Delete rating (Admin)'
                ],
                // Admin Only
                'dashboard' => [
                    'GET /api/dashboard' => 'Get admin dashboard stats (Admin)'
                ],
                'system_settings' => [
                    'GET /api/system-settings' => 'Get system settings (Admin)',
                    'POST /api/system-settings' => 'Add setting (Admin)',
                    'PUT /api/system-settings/{id}' => 'Update setting (Admin)',
                    'DELETE /api/system-settings/{id}' => 'Delete setting (Admin)'
                ],
                'activity_logs' => [
                    'GET /api/activity-logs' => 'Get activity logs (Admin)'
                ]
            ]
        ]);
        break;
}
?>