<?php
// =============================================
// api/upload_profile.php — Profile Photo Upload
// =============================================

date_default_timezone_set('Africa/Kampala');
require_once __DIR__ . '/../config/database.php';

function respond($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function getAuthToken() {
    $headers = getallheaders();
    $token = '';
    foreach ($headers as $name => $value) {
        if (strtolower($name) === 'authorization') {
            $token = trim($value);
            break;
        }
    }
    if (stripos($token, 'Bearer ') === 0) {
        $token = trim(substr($token, 7));
    }
    return $token;
}

// ── Authenticate ──
$token = getAuthToken();
if (empty($token)) {
    respond(['error' => 'Authentication required'], 401);
}

$stmt = $pdo->prepare("
    SELECT id FROM students 
    WHERE token = ? AND token_expiry > NOW() AND enrollment_status != 'Suspended'
    LIMIT 1
");
$stmt->execute([$token]);
$student = $stmt->fetch();

if (!$student) {
    respond(['error' => 'Invalid or expired token'], 401);
}

$studentId = (int) $student['id'];

// ── Only POST allowed ──
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}

// ── Check for uploaded file ──
if (!isset($_FILES['profile_image'])) {
    respond(['error' => 'No image uploaded'], 400);
}

$file = $_FILES['profile_image'];

// ── Check for upload errors ──
if ($file['error'] !== UPLOAD_ERR_OK) {
    respond(['error' => 'Upload failed with error code: ' . $file['error']], 400);
}

// ── Validate file size (max 5MB) ──
$maxSize = 5 * 1024 * 1024;
if ($file['size'] > $maxSize) {
    respond(['error' => 'File too large. Maximum 5MB'], 400);
}

// ── Validate MIME type ──
$allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);

if (!in_array($mimeType, $allowedTypes)) {
    respond(['error' => 'Only JPEG, PNG, and WebP images are allowed'], 400);
}

// ── Verify it's actually an image ──
$imageInfo = @getimagesize($file['tmp_name']);
if (!$imageInfo) {
    respond(['error' => 'File is not a valid image'], 400);
}

// ── Create uploads directory if not exists ──
$uploadDir = __DIR__ . '/../uploads/profile_images/';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

// ── Generate unique filename ──
$extension = match($mimeType) {
    'image/jpeg', 'image/jpg' => 'jpg',
    'image/png' => 'png',
    'image/webp' => 'webp',
    default => 'jpg'
};
$filename = 'profile_' . $studentId . '_' . bin2hex(random_bytes(8)) . '.' . $extension;
$uploadPath = $uploadDir . $filename;

// ── Move file ──
if (!move_uploaded_file($file['tmp_name'], $uploadPath)) {
    respond(['error' => 'Failed to save image'], 500);
}

// ── Delete old profile image if exists ──
$stmt = $pdo->prepare("SELECT profile_image FROM students WHERE id = ?");
$stmt->execute([$studentId]);
$old = $stmt->fetch();

if ($old && !empty($old['profile_image'])) {
    // Extract old filename if it's a local file
    if (strpos($old['profile_image'], 'profile_') !== false) {
        $oldFile = $uploadDir . basename($old['profile_image']);
        if (file_exists($oldFile)) {
            @unlink($oldFile);
        }
    }
}

// ── Build public URL ──
$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$projectPath = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME']))), '/');
$publicUrl = $protocol . $host . $projectPath . '/uploads/profile_images/' . $filename;

// ── Update DB ──
$stmt = $pdo->prepare("UPDATE students SET profile_image = ? WHERE id = ?");
$stmt->execute([$publicUrl, $studentId]);

respond([
    'success' => true,
    'message' => 'Profile photo updated',
    'data' => [
        'profile_image' => $publicUrl,
    ],
]);
?>