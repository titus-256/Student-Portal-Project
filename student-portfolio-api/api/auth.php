<?php
// =============================================
// api/auth.php — HARDENED with Full Validation
// Includes: register, login, logout, forgot, reset
// =============================================

date_default_timezone_set('Africa/Kampala');
require_once __DIR__ . '/../config/database.php';

// ═════════════════════════════════════════════
// RESPONSE HELPERS
// ═════════════════════════════════════════════

function respond($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function getJsonBody() {
    $raw = file_get_contents('php://input');
    if (empty($raw)) return [];
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

// ═════════════════════════════════════════════
// VALIDATION HELPERS
// ═════════════════════════════════════════════

function validateName($name) {
    $name = trim($name);
    if (empty($name)) return 'Full name is required';
    if (strlen($name) < 5) return 'Name must be at least 5 characters';
    if (strlen($name) > 100) return 'Name is too long';
    if (preg_match('/\d/', $name)) return 'Name cannot contain numbers';
    if (!preg_match('/^[a-zA-Z\s\'-]+$/', $name)) {
        return 'Name can only contain letters, spaces, hyphens, apostrophes';
    }
    return null;
}

function validateEmail($email) {
    $email = trim($email);
    if (empty($email)) return 'Email is required';
    if (strlen($email) > 100) return 'Email is too long';
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return 'Invalid email format';
    return null;
}

function validateStudentId($id) {
    $id = trim($id);
    if (empty($id)) return 'Student ID is required';
    if (strlen($id) < 4) return 'Student ID must be at least 4 characters';
    if (strlen($id) > 20) return 'Student ID is too long';
    if (!preg_match('/^[A-Za-z0-9-]+$/', $id)) {
        return 'Student ID can only contain letters, numbers, and hyphens';
    }
    return null;
}

function validateDepartment($dept) {
    if (empty($dept)) return null;
    $dept = trim($dept);
    if (strlen($dept) > 100) return 'Department is too long';
    if (preg_match('/\d/', $dept)) return 'Department cannot contain numbers';
    if (!preg_match('/^[a-zA-Z\s&.-]+$/', $dept)) {
        return 'Department contains invalid characters';
    }
    return null;
}

function validateYear($year) {
    if (empty($year)) return null;
    if (!preg_match('/^(year\s*)?[1-7]$/i', trim($year))) {
        return 'Year must be between 1 and 7';
    }
    return null;
}

function validateBio($bio) {
    if (empty($bio)) return null;
    if (strlen($bio) > 1000) return 'Bio cannot exceed 1000 characters';
    return null;
}

function isStrongPassword($password) {
    if (strlen($password) < 8) return 'Password must be at least 8 characters';
    if (!preg_match('/[A-Z]/', $password)) return 'Password must contain an uppercase letter';
    if (!preg_match('/[a-z]/', $password)) return 'Password must contain a lowercase letter';
    if (!preg_match('/[0-9]/', $password)) return 'Password must contain a number';
    if (!preg_match('/[^A-Za-z0-9]/', $password)) return 'Password must contain a special character (!@#$%^&*)';
    return null;
}

// ═════════════════════════════════════════════
// RATE LIMITING
// ═════════════════════════════════════════════

function checkRateLimit($pdo, $ip, $action = 'login', $maxAttempts = 5, $windowMinutes = 15) {
    $stmt = $pdo->prepare("
        SELECT COUNT(*) as attempts
        FROM activity_logs
        WHERE ip_address = ?
          AND action LIKE ?
          AND created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)
    ");
    $stmt->execute([$ip, "FAILED_$action%", $windowMinutes]);
    $result = $stmt->fetch();

    if ((int) $result['attempts'] >= $maxAttempts) {
        return false;
    }
    return true;
}

function logFailedAttempt($pdo, $action, $email = null) {
    try {
        $stmt = $pdo->prepare("
            INSERT INTO activity_logs (student_id, action, description, ip_address, user_agent)
            VALUES (NULL, ?, ?, ?, ?)
        ");
        $stmt->execute([
            "FAILED_$action",
            $email ? "Email: $email" : null,
            $_SERVER['REMOTE_ADDR'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null,
        ]);
    } catch (Exception $e) {
        // Silent fail
    }
}

// ═════════════════════════════════════════════
// AUTH LOGIC
// ═════════════════════════════════════════════

function registerStudent($pdo, $data) {
    $name       = trim($data['name'] ?? '');
    $email      = strtolower(trim($data['email'] ?? ''));
    $password   = $data['password'] ?? '';
    $studentId  = strtoupper(trim($data['student_id'] ?? ''));
    $department = trim($data['department'] ?? '');
    $year       = trim($data['year'] ?? '');
    $bio        = trim($data['bio'] ?? '');

    $errors = [];
    if ($e = validateName($name))            $errors['name'] = $e;
    if ($e = validateEmail($email))          $errors['email'] = $e;
    if ($e = isStrongPassword($password))    $errors['password'] = $e;
    if ($e = validateStudentId($studentId))  $errors['student_id'] = $e;
    if ($e = validateDepartment($department)) $errors['department'] = $e;
    if ($e = validateYear($year))            $errors['year'] = $e;
    if ($e = validateBio($bio))              $errors['bio'] = $e;

    if (!empty($errors)) {
        return ['error' => 'Please fix the errors below', 'fields' => $errors, 'status' => 400];
    }

    $stmt = $pdo->prepare("SELECT id FROM students WHERE email = ? OR student_id = ?");
    $stmt->execute([$email, $studentId]);
    if ($stmt->fetch()) {
        return ['error' => 'Email or Student ID already exists', 'status' => 409];
    }

    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    $token = bin2hex(random_bytes(32));
    $tokenExpiry = date('Y-m-d H:i:s', strtotime('+7 days'));

    try {
        $stmt = $pdo->prepare("
            INSERT INTO students 
            (name, email, password, student_id, department, year, bio, token, token_expiry)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $name, $email, $hashedPassword, $studentId,
            $department, $year, $bio, $token, $tokenExpiry
        ]);
    } catch (PDOException $e) {
        error_log('[REGISTER ERROR] ' . $e->getMessage());
        return ['error' => 'Registration failed. Please try again.', 'status' => 500];
    }

    return [
        'success' => true,
        'message' => 'Registration successful',
        'data' => [
            'id' => (int) $pdo->lastInsertId(),
            'name' => $name,
            'email' => $email,
            'student_id' => $studentId,
            'role' => 'student',
            'token' => $token
        ]
    ];
}

function loginUser($pdo, $email, $password) {
    $email = strtolower(trim($email));
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';

    if (empty($email) || empty($password)) {
        return ['error' => 'Email and password are required', 'status' => 400];
    }

    if (!checkRateLimit($pdo, $ip, 'login', 5, 15)) {
        return ['error' => 'Too many failed attempts. Please try again in 15 minutes.', 'status' => 429];
    }

    $stmt = $pdo->prepare("SELECT * FROM students WHERE email = ? LIMIT 1");
    $stmt->execute([$email]);
    $student = $stmt->fetch();

    if ($student && password_verify($password, $student['password'])) {
        if (isset($student['enrollment_status']) && $student['enrollment_status'] === 'Suspended') {
            logFailedAttempt($pdo, 'login', $email);
            return ['error' => 'Your account has been suspended', 'status' => 403];
        }

        $token = bin2hex(random_bytes(32));
        $tokenExpiry = date('Y-m-d H:i:s', strtotime('+7 days'));

        $pdo->prepare("UPDATE students SET token = ?, token_expiry = ? WHERE id = ?")
            ->execute([$token, $tokenExpiry, $student['id']]);

        return [
            'success' => true,
            'message' => 'Login successful',
            'data' => [
                'id' => (int) $student['id'],
                'name' => $student['name'],
                'email' => $student['email'],
                'student_id' => $student['student_id'],
                'department' => $student['department'],
                'year' => $student['year'],
                'profile_image' => $student['profile_image'],
                'bio' => $student['bio'],
                'role' => 'student',
                'token' => $token
            ]
        ];
    }

    $stmt = $pdo->prepare("SELECT * FROM admins WHERE email = ? AND is_active = 1 LIMIT 1");
    $stmt->execute([$email]);
    $admin = $stmt->fetch();

    if ($admin && password_verify($password, $admin['password'])) {
        $token = bin2hex(random_bytes(32));
        $tokenExpiry = date('Y-m-d H:i:s', strtotime('+7 days'));

        $pdo->prepare("UPDATE admins SET token = ?, token_expiry = ?, last_login = NOW() WHERE id = ?")
            ->execute([$token, $tokenExpiry, $admin['id']]);

        return [
            'success' => true,
            'message' => 'Admin login successful',
            'data' => [
                'id' => (int) $admin['id'],
                'name' => $admin['name'],
                'email' => $admin['email'],
                'employee_id' => $admin['employee_id'],
                'department' => $admin['department'],
                'profile_image' => $admin['profile_image'],
                'role' => 'admin',
                'token' => $token
            ]
        ];
    }

    logFailedAttempt($pdo, 'login', $email);
    return ['error' => 'Invalid email or password', 'status' => 401];
}

function logoutUser($pdo) {
    $headers = getallheaders();
    $token = $headers['Authorization'] ?? '';

    if ($token) {
        $pdo->prepare("UPDATE students SET token = NULL, token_expiry = NULL WHERE token = ?")
            ->execute([$token]);
        $pdo->prepare("UPDATE admins SET token = NULL, token_expiry = NULL WHERE token = ?")
            ->execute([$token]);
    }

    return ['success' => true, 'message' => 'Logged out successfully'];
}

// ═════════════════════════════════════════════
// PASSWORD RESET
// ═════════════════════════════════════════════

function forgotPassword($pdo, $email) {
    $email = strtolower(trim($email));

    if (empty($email)) {
        return ['error' => 'Email is required', 'status' => 400];
    }

    if (validateEmail($email)) {
        return ['error' => 'Invalid email format', 'status' => 400];
    }

    // Rate limit password reset requests
    $ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
    if (!checkRateLimit($pdo, $ip, 'forgot', 3, 15)) {
        return ['error' => 'Too many reset requests. Please try again later.', 'status' => 429];
    }

    $stmt = $pdo->prepare("SELECT id, email, name FROM students WHERE email = ?");
    $stmt->execute([$email]);
    $user = $stmt->fetch();

    // Silent success if user doesn't exist (prevents email enumeration)
    if (!$user) {
        return ['success' => true, 'message' => 'If this email exists, a reset link has been sent.'];
    }

    $resetToken = bin2hex(random_bytes(32));
    $resetExpiry = date('Y-m-d H:i:s', strtotime('+1 hour'));

    $pdo->prepare("UPDATE students SET reset_token = ?, reset_token_expiry = ? WHERE id = ?")
        ->execute([$resetToken, $resetExpiry, $user['id']]);

    // Load PHPMailer
    require_once __DIR__ . '/../phpmailer/src/PHPMailer.php';
    require_once __DIR__ . '/../phpmailer/src/SMTP.php';
    require_once __DIR__ . '/../phpmailer/src/Exception.php';

    $smtpUsername = getenv('STUDENT_PORTFOLIO_SMTP_USERNAME');
    $smtpPassword = getenv('STUDENT_PORTFOLIO_SMTP_PASSWORD');
    $fromAddress = getenv('STUDENT_PORTFOLIO_SMTP_FROM_ADDRESS');
    $smtpPortSetting = getenv('STUDENT_PORTFOLIO_SMTP_PORT');
    $smtpPort = $smtpPortSetting === false || $smtpPortSetting === ''
        ? 587
        : filter_var($smtpPortSetting, FILTER_VALIDATE_INT);

    if (
        $smtpUsername === false || $smtpUsername === '' ||
        $smtpPassword === false || $smtpPassword === '' ||
        $fromAddress === false || filter_var($fromAddress, FILTER_VALIDATE_EMAIL) === false ||
        $smtpPort === false || $smtpPort < 1 || $smtpPort > 65535
    ) {
        error_log('[MAIL ERROR] SMTP configuration is missing or invalid.');
        return ['error' => 'Email could not be sent. Please try again later.', 'status' => 500];
    }

    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    try {
        $mail->isSMTP();
        $mail->Host       = getenv('STUDENT_PORTFOLIO_SMTP_HOST') ?: 'smtp.gmail.com';
        $mail->SMTPAuth   = true;
        $mail->Username   = $smtpUsername;
        $mail->Password   = $smtpPassword;
        $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port       = $smtpPort;

        $mail->setFrom($fromAddress, getenv('STUDENT_PORTFOLIO_SMTP_FROM_NAME') ?: 'Student Portfolio');
        $mail->addAddress($user['email'], $user['name']);

        $mail->isHTML(true);
        $mail->Subject = 'Password Reset Request - Student Portfolio';

        $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
        $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
        $projectPath = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME']))), '/');
        $baseUrl = $protocol . $host . $projectPath;

        $resetLink = $baseUrl . '/reset-password.php?token=' . urlencode($resetToken);

        $mail->Body = "
            <html>
            <body style='font-family: Arial, sans-serif; color: #333;'>
                <div style='max-width: 600px; margin: 0 auto; padding: 20px;'>
                    <div style='background-color: #3498db; color: white; padding: 20px; text-align: center;'>
                        <h1>Student Portfolio</h1>
                    </div>
                    <div style='padding: 30px; background-color: #f9f9f9;'>
                        <h2>Hello {$user['name']},</h2>
                        <p>We received a request to reset your password. Click the button below:</p>
                        <p style='text-align: center;'>
                            <a href='{$resetLink}' style='display: inline-block; background-color: #3498db; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px;'>Reset Password</a>
                        </p>
                        <p>Or copy this link:</p>
                        <p><a href='{$resetLink}'>{$resetLink}</a></p>
                        <p><strong>This link expires in 1 hour.</strong></p>
                        <p>If you didn't request this, please ignore this email.</p>
                    </div>
                    <div style='text-align: center; padding: 20px; color: #888; font-size: 12px;'>
                        <p>© 2026 Student Portfolio. All rights reserved.</p>
                    </div>
                </div>
            </body>
            </html>
        ";

        $mail->AltBody = "Hello {$user['name']},\n\nReset your password: {$resetLink}\n\nExpires in 1 hour.";

        $mail->send();

        return ['success' => true, 'message' => 'Reset link sent to your email.'];
    } catch (Exception $e) {
        error_log('[MAIL ERROR] ' . $mail->ErrorInfo);
        return ['error' => 'Email could not be sent. Please try again later.', 'status' => 500];
    }
}

function resetPassword($pdo, $token, $newPassword) {
    $token = trim($token ?? '');
    $newPassword = $newPassword ?? '';

    if (empty($token) || empty($newPassword)) {
        return ['error' => 'Token and new password are required', 'status' => 400];
    }

    $passwordCheck = isStrongPassword($newPassword);
    if ($passwordCheck) {
        return ['error' => $passwordCheck, 'status' => 400];
    }

    $stmt = $pdo->prepare("SELECT id, reset_token_expiry FROM students WHERE reset_token = ?");
    $stmt->execute([$token]);
    $user = $stmt->fetch();

    if (!$user) {
        return ['error' => 'Invalid or expired token', 'status' => 400];
    }

    $now = new DateTime();
    $expiry = new DateTime($user['reset_token_expiry']);

    if ($now > $expiry) {
        return ['error' => 'Token has expired', 'status' => 400];
    }

    $hashed = password_hash($newPassword, PASSWORD_DEFAULT);

    $pdo->prepare("UPDATE students SET password = ?, reset_token = NULL, reset_token_expiry = NULL WHERE id = ?")
        ->execute([$hashed, $user['id']]);

    return ['success' => true, 'message' => 'Password reset successfully. You can now login.'];
}

// ═════════════════════════════════════════════
// ROUTER
// ═════════════════════════════════════════════

$method = $_SERVER['REQUEST_METHOD'];
$data = getJsonBody();
$action = $_GET['action'] ?? $data['action'] ?? '';

if ($method !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

switch ($action) {

    case 'register':
        $result = registerStudent($pdo, $data);
        respond($result, $result['status'] ?? 200);
        break;

    case 'login':
        $result = loginUser($pdo, $data['email'] ?? '', $data['password'] ?? '');
        respond($result, $result['status'] ?? 200);
        break;

    case 'logout':
        respond(logoutUser($pdo));
        break;

    case 'forgot':
        $result = forgotPassword($pdo, $data['email'] ?? '');
        respond($result, $result['status'] ?? 200);
        break;

    case 'reset':
        $result = resetPassword($pdo, $data['token'] ?? '', $data['new_password'] ?? '');
        respond($result, $result['status'] ?? 200);
        break;

    default:
        respond(['error' => 'Invalid action'], 404);
}
?>