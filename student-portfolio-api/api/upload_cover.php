<?php
// Profile cover image upload/removal endpoint.
date_default_timezone_set('Africa/Kampala');
require_once __DIR__ . '/../config/database.php';

function respond($data, $status = 200) {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function getAuthToken() {
    $headers = function_exists('getallheaders') ? getallheaders() : [];
    foreach ($headers as $name => $value) {
        if (strtolower($name) === 'authorization') {
            $token = trim($value);
            return stripos($token, 'Bearer ') === 0 ? trim(substr($token, 7)) : $token;
        }
    }
    return trim($_SERVER['HTTP_AUTHORIZATION'] ?? '');
}

$token = getAuthToken();
if ($token === '') {
    respond(['error' => 'Authentication required'], 401);
}

$stmt = $pdo->prepare("SELECT id, cover_image FROM students WHERE token = ? AND token_expiry > NOW() AND enrollment_status != 'Suspended' LIMIT 1");
$stmt->execute([$token]);
$student = $stmt->fetch();
if (!$student) {
    respond(['error' => 'Invalid or expired token'], 401);
}
$studentId = (int) $student['id'];
$uploadDir = __DIR__ . '/../uploads/cover_images/';

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $oldCover = $student['cover_image'] ?? '';
    $stmt = $pdo->prepare('UPDATE students SET cover_image = NULL WHERE id = ?');
    $stmt->execute([$studentId]);
    if ($oldCover !== '' && strpos($oldCover, 'cover_') !== false) {
        $oldFile = $uploadDir . basename(parse_url($oldCover, PHP_URL_PATH) ?: $oldCover);
        if (is_file($oldFile)) @unlink($oldFile);
    }
    respond(['success' => true, 'message' => 'Cover photo removed', 'data' => ['cover_image' => null]]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Method not allowed'], 405);
}
if (!isset($_FILES['cover_image'])) {
    respond(['error' => 'No cover image uploaded'], 400);
}
$file = $_FILES['cover_image'];
if ($file['error'] !== UPLOAD_ERR_OK) {
    respond(['error' => 'Upload failed with error code: ' . $file['error']], 400);
}
if ($file['size'] > 5 * 1024 * 1024) {
    respond(['error' => 'File too large. Maximum 5MB'], 400);
}

$finfo = finfo_open(FILEINFO_MIME_TYPE);
$mimeType = finfo_file($finfo, $file['tmp_name']);
finfo_close($finfo);
$extensions = ['image/jpeg' => 'jpg', 'image/jpg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
if (!isset($extensions[$mimeType]) || !@getimagesize($file['tmp_name'])) {
    respond(['error' => 'Only valid JPEG, PNG, and WebP images are allowed'], 400);
}
if (!is_dir($uploadDir) && !mkdir($uploadDir, 0755, true) && !is_dir($uploadDir)) {
    respond(['error' => 'Could not create cover image directory'], 500);
}

$filename = 'cover_' . $studentId . '_' . bin2hex(random_bytes(8)) . '.' . $extensions[$mimeType];
$uploadPath = $uploadDir . $filename;
if (!move_uploaded_file($file['tmp_name'], $uploadPath)) {
    respond(['error' => 'Failed to save cover image'], 500);
}

$protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://';
$host = $_SERVER['HTTP_HOST'] ?? 'localhost';
$projectPath = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME']))), '/');
$publicUrl = $protocol . $host . $projectPath . '/uploads/cover_images/' . $filename;
$pdo->prepare('UPDATE students SET cover_image = ? WHERE id = ?')->execute([$publicUrl, $studentId]);

$oldCover = $student['cover_image'] ?? '';
if ($oldCover !== '' && strpos($oldCover, 'cover_') !== false) {
    $oldFile = $uploadDir . basename(parse_url($oldCover, PHP_URL_PATH) ?: $oldCover);
    if (is_file($oldFile)) @unlink($oldFile);
}

respond(['success' => true, 'message' => 'Cover photo updated', 'data' => ['cover_image' => $publicUrl]]);
?>
